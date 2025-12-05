const mongoose=require("mongoose")

const dbconnection=async()=>{
    try{
        await mongoose.connect(process.env.MONGODB_URL)
        console.log("database conection succcessfully")

    }catch(error){
        console.log("db connection failed")
    }
}
module.exports=dbconnection