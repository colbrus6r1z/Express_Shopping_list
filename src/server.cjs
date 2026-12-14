const PORT = Number(process.env.PORT) || 5173

import('./app.js')
  .then(({ default: app }) => {
    app.listen(PORT, () => {
      console.log(`Server listening at http://localhost:${PORT}`)
    })
  })
  .catch((error) => {
    console.error('Failed to start the Express server:', error)
    process.exitCode = 1
  })