param(
  [switch]$Clean
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

# 1. Ensure JDK 17 is prioritized over any newer JDK on PATH
if (-not $env:JAVA_HOME -or -not (Test-Path "$env:JAVA_HOME\bin\java.exe")) {
  $jdk17 = Get-ChildItem "C:\Program Files\Microsoft\jdk-17*" -Directory -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($jdk17) {
    $env:JAVA_HOME = $jdk17.FullName
  }
}
if ($env:JAVA_HOME) {
  $env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
}

if (-not $env:ANDROID_HOME -or -not (Test-Path $env:ANDROID_HOME)) {
  $defaultSdk = Join-Path $env:LOCALAPPDATA "Android\Sdk"
  if (Test-Path $defaultSdk) {
    $env:ANDROID_HOME = $defaultSdk
  }
}
if (-not $env:ANDROID_HOME -or -not (Test-Path $env:ANDROID_HOME)) {
  throw "ANDROID_HOME no configurado. Instala Android SDK antes de compilar el APK."
}

Write-Host "JAVA_HOME: $env:JAVA_HOME"
Write-Host "ANDROID_HOME: $env:ANDROID_HOME"

# 2. Ensure local release keystore exists (gitignored)
$KeystoreDir = Join-Path $ProjectRoot "keystores"
New-Item -ItemType Directory -Force -Path $KeystoreDir | Out-Null
$KeystoreEnvFile = Join-Path $KeystoreDir ".keystore.env"

$StoreFile = $env:NEBULAX_KEYSTORE_PATH
$StorePass = $env:NEBULAX_KEYSTORE_PASSWORD
$KeyAlias = $env:NEBULAX_KEY_ALIAS
$KeyPass = $env:NEBULAX_KEY_PASSWORD

if (-not $StoreFile) {
  $StoreFile = Join-Path $KeystoreDir "nebulax-release.keystore"
}
if (-not $KeyAlias) {
  $KeyAlias = "nebulax-release"
}

if ((Test-Path $KeystoreEnvFile) -and (-not $StorePass)) {
  Get-Content $KeystoreEnvFile | ForEach-Object {
    if ($_ -match '^([^=]+)=(.*)$') {
      $k = $Matches[1].Trim()
      $v = $Matches[2].Trim()
      if ($k -eq 'STORE_PASS' -and -not $StorePass) { $StorePass = $v }
      if ($k -eq 'KEY_PASS' -and -not $KeyPass) { $KeyPass = $v }
      if ($k -eq 'KEY_ALIAS' -and $v) { $KeyAlias = $v }
    }
  }
}

if (-not (Test-Path $StoreFile)) {
  if (-not $StorePass) {
    $StorePass = [System.Guid]::NewGuid().ToString("N")
  }
  if (-not $KeyPass) {
    $KeyPass = $StorePass
  }
  $utf8NoBom = New-Object System.Text.UTF8Encoding $false
  [System.IO.File]::WriteAllText(
    $KeystoreEnvFile,
    "STORE_PASS=$StorePass`nKEY_PASS=$KeyPass`nKEY_ALIAS=$KeyAlias`n",
    $utf8NoBom
  )
  Write-Host "Generando keystore de firma local en $StoreFile..."
  & "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -v -storetype PKCS12 -keystore $StoreFile -alias $KeyAlias -keyalg RSA -keysize 2048 -validity 10000 -startdate "2020/01/01 00:00:00" -storepass $StorePass -keypass $KeyPass -dname "CN=NebulaX Studio, OU=Mobile, O=NebulaX Studio, L=Lima, S=Lima, C=PE"
  if ($LASTEXITCODE -ne 0) {
    throw "Fallo al generar el keystore con keytool."
  }
}

if (-not $KeyPass) {
  $KeyPass = $StorePass
}

# 3. Run expo prebuild --platform android when needed
$env:CI = "1"
$AppGradlePath = Join-Path $ProjectRoot "android\app\build.gradle"
if ($Clean -or -not (Test-Path $AppGradlePath)) {
  $prebuildArgs = @("expo", "prebuild", "--platform", "android", "--non-interactive")
  if ($Clean) {
    $prebuildArgs += "--clean"
  }
  Write-Host "Ejecutando: npx.cmd $($prebuildArgs -join ' ')"
  & npx.cmd @prebuildArgs
  if ($LASTEXITCODE -ne 0) {
    throw "Fallo expo prebuild."
  }
}

# 4. Configure release signing in android/app/build.gradle (gitignored)
if (-not (Test-Path $AppGradlePath)) {
  throw "No se encontró $AppGradlePath."
}
$gradleContent = Get-Content $AppGradlePath -Raw
$gradleChanged = $false
if ($gradleContent -notmatch "nebulaxRelease") {
  $signingSnippet = @"
    signingConfigs {
        nebulaxRelease {
            enableV1Signing true
            enableV2Signing true
            enableV3Signing true
            if (project.hasProperty('NEBULAX_STORE_FILE')) {
                storeFile file(project.property('NEBULAX_STORE_FILE'))
                storePassword project.property('NEBULAX_STORE_PASSWORD')
                keyAlias project.property('NEBULAX_KEY_ALIAS')
                keyPassword project.property('NEBULAX_KEY_PASSWORD')
            }
        }
"@
  $gradleContent = $gradleContent -replace "signingConfigs\s*\{", $signingSnippet
  $gradleContent = $gradleContent -replace "(release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug", "`$1signingConfig signingConfigs.nebulaxRelease"
  $gradleChanged = $true
} elseif ($gradleContent -notmatch "enableV1Signing") {
  $gradleContent = $gradleContent -replace "(nebulaxRelease\s*\{)", "`$1`n            enableV1Signing true`n            enableV2Signing true`n            enableV3Signing true"
  $gradleChanged = $true
}
if ($gradleContent -notmatch "C:/x/a") {
  $gradleContent = $gradleContent -replace 'externalNativeBuild\s*\{\s*cmake\s*\{\s*buildStagingDirectory\s*=\s*file\("C:/nx_cxx/app"\)\s*\}\s*\}', ''
  $gradleContent = $gradleContent -replace "(android\s*\{)", "`$1`n    externalNativeBuild { cmake { version = `"3.31.6`"; buildStagingDirectory = file(`"C:/x/a`") } }"
  $gradleChanged = $true
}
if ($gradleChanged) {
  $utf8NoBom = New-Object System.Text.UTF8Encoding $false
  [System.IO.File]::WriteAllText($AppGradlePath, $gradleContent, $utf8NoBom)
}

# 4.5 Use a short CMake buildStagingDirectory for library modules
$RootGradlePath = Join-Path $ProjectRoot "android\build.gradle"
if (Test-Path $RootGradlePath) {
  $rootGradle = Get-Content $RootGradlePath -Raw
  $rootGradle = $rootGradle -replace "(?ms)\r?\n// nx_cxx_lib[\s\S]*$", ""
  if ($rootGradle -notmatch "nx_cxx_v3") {
    $cxxPatch = @"

// nx_cxx_v3
subprojects { p ->
  p.plugins.withId('com.android.library') {
    if (p.android?.externalNativeBuild?.cmake != null) {
      p.android.externalNativeBuild.cmake.version = "3.31.6"
      p.android.externalNativeBuild.cmake.buildStagingDirectory = new File("C:/x/" + p.name.take(8))
    }
  }
}
"@
    $utf8NoBom = New-Object System.Text.UTF8Encoding $false
    [System.IO.File]::WriteAllText($RootGradlePath, $rootGradle + $cxxPatch, $utf8NoBom)
  }
}

# 5. Build Release APK with Gradle
$AndroidDir = Join-Path $ProjectRoot "android"
Push-Location $AndroidDir
try {
  Write-Host "Compilando APK Release con Gradle..."
  & .\gradlew.bat assembleRelease --no-daemon "-PNEBULAX_STORE_FILE=$StoreFile" "-PNEBULAX_STORE_PASSWORD=$StorePass" "-PNEBULAX_KEY_ALIAS=$KeyAlias" "-PNEBULAX_KEY_PASSWORD=$KeyPass"
  if ($LASTEXITCODE -ne 0) {
    throw "Fallo gradlew assembleRelease."
  }
} finally {
  Pop-Location
}

# 6. Copy signed APK to build/
$RawApk = Join-Path $ProjectRoot "android\app\build\outputs\apk\release\app-release.apk"
if (-not (Test-Path $RawApk)) {
  throw "No se generó $RawApk."
}
$BuildDir = Join-Path $ProjectRoot "build"
New-Item -ItemType Directory -Force -Path $BuildDir | Out-Null
$Pkg = Get-Content (Join-Path $ProjectRoot "package.json") -Raw | ConvertFrom-Json
$OutApk = Join-Path $BuildDir "EncuentraElNumero-v$($Pkg.version).apk"
Copy-Item $RawApk $OutApk -Force
$SizeMB = [Math]::Round((Get-Item $OutApk).Length / 1MB, 2)
Write-Host "APK generado correctamente: $OutApk ($SizeMB MB)"
