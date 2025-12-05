const jwt=require("jsonwebtoken")


const AdminCheckAdmin=(req,res,next)=>{
     const token=req?.body?.token||req?.query?.token||req?.headers["authorization"]||req?.headers["x-access-token"]
        if(!token){
            return res.status(401).json({
                message:"access denied. no token provided"
            })
        }
        try{
            const decoded= jwt.verify(token,process.env.JWT_SECRET_ADMIN)
            if(decoded.role!=="admin"){
                return res.status(403).json({ 
                    message: "Access denied. Admin only." 
                });
            }
            req.user=decoded
    
        }catch(error){
            return res.status(400).json({
                message:"Invalid token",
                
            })
        }
        return next()
}
module.exports=AdminCheckAdmin