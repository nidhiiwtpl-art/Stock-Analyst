import mongoose from "mongoose"

const stockSchema = new mongoose.Schema({
    symbol:{
        type:String,
        required:true,
        uppercase:true,
        trim:true
    },
    name:String,
    exchange:String,
    instrumentKey: String,
    sector:String
})

export default mongoose.models.Stock || mongoose.model("Stock",stockSchema);