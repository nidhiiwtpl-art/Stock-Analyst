import mongoose from "mongoose";

const watchListSchema = new mongoose.Schema({
    name:{
        type:String,
        default: "My watchList"
    },
    symbols: [{
        type:String,
        uppercase:true,
        trim:true
    }]
},{timestamps:true});

export default mongoose.models.WatchList || mongoose.model("WatchList", watchListSchema);