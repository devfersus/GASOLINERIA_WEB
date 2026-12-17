Set-Location 'C:\Users\Carlos Pinco\Pictures\GASOLINERIA- PATRICK\FRONTEND'
# Create Vite project inline (no interactive prompts)
npm create vite@latest . -- --template react-ts --yes 2>&1 | Select-Object -Last 5
Write-Host "Vite project created"
