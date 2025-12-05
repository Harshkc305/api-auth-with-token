const { hasedpassword, comparePassword } = require("../helper/hashedPassword");
const User=require("../models/user")
const jwt=require("jsonwebtoken")
const sendEmailVerificationOTP=require("../helper/sendEmail")
const EmailVerifyModule=require("../models/otpModule")
const transporter=require("../config/emailConfig")
const bcrypt=require("bcryptjs")


class apiController{

    async Register(req,res){
        try{
            const {name, email, password, role}=req.body;
            if(!name||!email||!password){
                return res.status(400).json({
                    message:"all field ars required"
                })
            }

            const existinguser=await User.findOne({email});
            if(existinguser){
                return res.status(400).json({
                    message:"user already exists"
                })
            }

            const hashpassword=await hasedpassword(password)

            const userdata=new User({
                name,
                email,
                password:hashpassword,
                role: role || "user"
            })

            const user=await userdata.save();

            sendEmailVerificationOTP(req,user)


            return res.status(201).json({
                message:"user register successfully",
                data:user
            })


            

        }catch(error){
             return res.status(500).json({
                message:"internal server error",
                error:error.message
            })
        }
    }


    async verifyEmail(req,res){
        try{
            const {email,otp}=req.body;

            if(!email||!otp){
                return res.status(400).json({
                    status:false,
                    message:"all field are required"
                })
            }

            const existinguser=await User.findOne({email})

            if(!existinguser){
                return res.status(400).json({
                    status:"fail",
                    message:"user not found, please register"
                })
            }
            if(existinguser.is_verified){
                return res.status(400).json({
                    status:false,
                    message:"user already verifyed, please login"
                })
            }
            const emailVerification=await EmailVerifyModule.findOne({userId:existinguser._id,otp});

            if(!emailVerification){
                if(!existinguser.is_verified){
                    await sendEmailVerificationOTP(req,existinguser);
                    return res.status(400).json({
                        status:false,
                        message:"invalid otp, new otp send email"
                    })
                }
                return res.status(400).json({
                    status:false,
                    message:"invalid otp"
                })
            }
            // check if otp is expired
            const currentTime=new Date();
            // 15*60*1000=15 minutes in milliseconds
            const ExpirationTime=new Date(emailVerification.createdAt.getTime()+15*60*1000);
            if(currentTime>ExpirationTime){
                await sendEmailVerificationOTP(req,existinguser);
                return res.status(400).json({
                    status:"fail",
                    message:"otp expire, new otp send to your email"
                })
            }


            // otp is valid  or not expire, mark email as verified

            existinguser.is_verified=true;
            await existinguser.save()

            // delete otp record from db

            await EmailVerifyModule.deleteMany({userId:existinguser._id});
            return res.status(200).json({
                status:true,
                message:"email verifyed successfully, your can now login"
            })

            

        }catch{
            console.log(error.message),
            res.status(500).json({
                massage:"unable to verify this email try again later"
            })
        }

    }



    async Login(req,res){
        try{
            const {email,password}=req.body;

            if(!email||!password){
                return res.status(400).json({
                    message:"all fields are required"
                })
            }

            const existinguser= await User.findOne({email})
            console.log("exsistiong user",existinguser)

            if(!existinguser){
                return res.status(400).json({
                    message:"user not found, please register"
                })
            }

            if(!existinguser.is_verified){
                return res.status(400).json({
                    message:"please verify your email to login "
                })
            }

            const isMatch=await comparePassword(password,existinguser.password)
            if(!isMatch){
                return res.status(400).json({
                    message:"invalid cridencial"
                })
            }

            const token=jwt.sign({
                _id:existinguser._id,
                name:existinguser.name,
                email:existinguser.email,
                role:existinguser.role
            },existinguser.role==="admin" ? process.env.JWT_SECRET_ADMIN:process.env.JWT_SECRET,{expiresIn:"1h"})


            return res.status(200).json({
                message:"login successful",
                token:token,
                user:{
                    _id:existinguser._id,
                    name:existinguser.name,
                    email:existinguser.email
                },
                
            })

        }catch(error){
            return res.status(500).json({
                message:"internal server error"
            })
        }
    }

    async resetPasswordLink(req,res){
        try{
            const {email}=req.body
            if(!email){
                return res.status(400).json({
                    massage:"email is required"
                })
            }

            const user=await User.findOne({email});

            if(!user){
                return res.status(400).json({
                    message:"email doesnot exjist"
                })
            }

            // genrate reset token

            const secret=user._id + process.env.JWT_SECRET_KEY;
            const token=jwt.sign({userID:user._id},secret,{expiresIn:"20m"})
            // reset link and this link genreate by frontend devloper
            const resetLink=`${process.env.FRONTEND_HOST}/account/reset-password-confirm/${user._id}/${token}`;
            console.log(resetLink)
            // send password reset link to user email

            await transporter.sendMail({
                from:process.env.EMAIL_FROM,
                to:user.email,
                subject:"Password Reset Link",
                html:`<p>hello ${user.name},</p><p> click <a href=${resetLink}>hear</a> to reset your password. this will expire in 20 minut.</p>`

            })
            res.status(200).json({
                status:true,
                message:"password reset link send to your email"
            })

        }catch(error){
            return res.status(500).json({
                status:false,
                message:"internal server error"
            })
        }
    }

    async resetPassword(req,res){
        try{
            const {password,confirm_password}=req.body;
            const{id,token}=req.params;
            const user=await User.findById(id);
            if(!user){
                return res.status(400).json({
                    massage:"user not found"
                })
            }

            // verify token

            const new_secret=user.id + process.env.JWT_SECRET_KEY;
            jwt.verify(token,new_secret);

            if(!password || !confirm_password){
                return res.status(400).json({
                    status:false,
                    massage:"all field is required"
                })
            }

            if(password !==confirm_password){
                return res.status(400).json({
                    status:false,
                    message:"password are confirm password must be same"
                })
            }

            // generate salt and hash password
            const salt=await bcrypt.genSalt(10);
            const newHasPassword= await bcrypt.hash(password,salt);

            await User.findByIdAndUpdate(user.id,{$set:{password:newHasPassword}});

            res.status(200).json({
                status:"succes",
                message:"password reset successfully, you can now login with new password"
            })

        }catch(error){
            return res.status(500).json({
                message:"internal server error",
                error:error.message
            })
        }
    }

    async updatePassword(req,res){
        try{
            const user_id=req.body.user_id;
            const {password}=req.body;
            if(!password){
                return res.status(400).json({
                    message:"password is required"
                })
            }

            const userdata=await User.findOne({_id:user_id})
            if(userdata){
                const newPassword=await hasedpassword(password);
                const Updateuser=await User.findByIdAndUpdate({_id:user_id},
                    {
                        $set:{
                            password:newPassword
                        }
                    }
                );
                res.status(200).json({
                    message:"password update successfully"
                })
            }else{
                res.status(400).json({
                    message:"password not updateed"
                })
            }

        }catch(error){
            res.status(400).json({
                message:"password not updated"
            })
        }
    }

    async Dashboard(req,res){
        try{
            return res.status(200).json({
                message:"welcome to dashboard"
            })
        }catch(error){
            throw error
        }
    }
    // admin dashboars
    async AdminDashboard(req,res){
        try{
            return res.status(200).json({
                message:"welcome to admin dashboard"
            })
        }catch(error){
            throw error
        }
    }

}

module.exports=new apiController