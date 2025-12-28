const express = require('express');
let app = express();
let connectDB = require('./config/db');
connectDB();
// let port = 3000;
const dotenv = require('dotenv').config();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const port = process.env.PORT || 3100;


app.get('/',(req,res)=> {
    res.status(200).send('Hello world');

});

app.use('/auth/users', require('./routes/user.route.js'));
app.use('/auth/users', require('./routes/user.route.js'))
app.use('/auth/me', require('./routes/user.route.js'))



app.listen(port, ()=> {
    console.log(`Server is running on port ${port}`);
});
