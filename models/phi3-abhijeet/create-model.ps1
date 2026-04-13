$ErrorActionPreference = "Stop"

$modelName = "phi3:mini-abhijeet"
$modelfile = Join-Path $PSScriptRoot "Modelfile"

Write-Host "Creating Ollama model '$modelName' from $modelfile..."
ollama create $modelName -f $modelfile

Write-Host ""
Write-Host "Done. Test it with:"
Write-Host "ollama run $modelName"
