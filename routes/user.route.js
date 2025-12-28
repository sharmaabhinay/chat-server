let express = require('express');
let router = express.Router();
let {register, login,verifyToken} = require('../controllers/user.controller.js');
const userAuth = require('../middlewares/user.auth.js');

router.route('/register').post(register)
router.route('/login').post(login);
router.route('/').post(userAuth, verifyToken);


module.exports = router;