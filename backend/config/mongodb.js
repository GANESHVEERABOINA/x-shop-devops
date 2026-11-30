import mongoose from "mongoose";
import { getDatabaseName } from "./env.js";

const connectDB = async () => {

    mongoose.connection.on('connected', () => {
        console.log("DB Connected");
    })

    await mongoose.connect(process.env.MONGODB_URI, {
        dbName: getDatabaseName()
    })

}

export default connectDB;
