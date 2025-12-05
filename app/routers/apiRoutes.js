const express=require("express")
const apicontroller = require("../controllers/apicontroller")
const AuthCheck = require("../middleware/authCheck")
const AdminCheckAdmin = require("../middleware/adminAuthCheck")

const router=express.Router()

// api routes
router.post("/register",apicontroller.Register)
router.post("/verify-email",apicontroller.verifyEmail)
router.post("/login",apicontroller.Login)
router.post("/reset-password-link",apicontroller.resetPasswordLink)
router.post("/reset-password/:id/:token",apicontroller.resetPassword)

// protected routes
router.post("/update-password",AuthCheck,apicontroller.updatePassword)
router.get("/dashboard",AuthCheck,apicontroller.Dashboard)


// admin routes-------

router.get("/admin-dashboard",AdminCheckAdmin,apicontroller.AdminDashboard)
module.exports=router