require("dotenv").config()
const express=require("express")
const dbcon=require("./app/config/dbcon")
const app=express()


dbcon()

// view ejs engine
app.set("view engine", "ejs")
app.set("views", "views")


app.use(express.urlencoded({extended:true}));
app.use(express.json())

// api router------------
const apiRouter=require("./app/routers/apiRoutes")
app.use("/api",apiRouter)



const PORT=process.env.PORT || 1206;
app.listen(PORT,()=>{
    console.log(`server is running on port @http://localhost:${PORT}`)
})

