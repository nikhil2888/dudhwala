app.get('/sw.js', (req,res) => {
  res.sendFile(__dirname + '/public/sw.js');
});
