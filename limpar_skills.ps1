# Move as skills de anúncio/produto (fora do escopo do canal) para _arquivo\ e para de rastrear arquivos sensíveis no git.
$ErrorActionPreference = "Stop"
$fora = "ad-remake","ad-variation","performance-ads","pgc","tvc","ugc","product-listing-video","talking-head"
New-Item -ItemType Directory -Force "_arquivo\skills" | Out-Null
foreach ($s in $fora) {
  if (Test-Path ".agents\skills\$s") { git mv ".agents\skills\$s" "_arquivo\skills\$s"; Write-Host "movida: $s" }
}
# Garante que nada sensível ou pesado continua no índice do git (os arquivos locais ficam)
git rm -r --cached --ignore-unmatch credentials renders/*.mp4 | Out-Null
git status --short
