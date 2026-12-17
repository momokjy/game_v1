param(
  [Parameter(Mandatory=$true)][string]$Src,
  [Parameter(Mandatory=$true)][string[]]$Names,
  [string]$OutDir = (Join-Path $PSScriptRoot '..\assets\portraits'),
  [int]$Size = 224
)
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile($Src)
$cw = [int]($img.Width / 2)
$ch = [int]($img.Height / 2)
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
for ($i = 0; $i -lt $Names.Count -and $i -lt 4; $i++) {
  $qx = $i % 2
  $qy = [math]::Floor($i / 2)
  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $margin = 2
  $srcRect = New-Object System.Drawing.Rectangle(($qx * $cw + $margin), ($qy * $ch + $margin), ($cw - 2 * $margin), ($ch - 2 * $margin))
  $dstRect = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
  $g.DrawImage($img, $dstRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $out = Join-Path $OutDir ($Names[$i] + '.png')
  $bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Host "wrote $out"
}
$img.Dispose()
