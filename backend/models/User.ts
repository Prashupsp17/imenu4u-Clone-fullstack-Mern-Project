import mongoose, { Schema, Document, Model } from 'mongoose';

export type UserRole = "admin" | "owner" | "customer";

export interface IUser extends Document {
    name: string;
    email: string;
    passwordHash: string;
    phone?: string;
    role: UserRole;
    isActive: boolean;
    customFields?: Record<string, unknown>;
    lastFormKey?: string;
    lastFormVersion?: number;
    createdAt: Date;
    updatedAt: Date;
}

const userSchema = new mongoose.Schema<IUser>(
    {
        name:{
            type:String,
            required:true,
            trim:true
        },
       email:{
        type:String,
        required:true,
        unique:true,trim:true,
        lowercase:true,
        validate:{
            validator:(email:string) => {
                return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
            },
            message:"Invalid email address"
        },
       
        },
        passwordHash:{
            type:String,
            required:true,
        },
        phone:{
            type:String,
            trim:true,
            validate:{
                validator:(phone:string) => {
                    return /^[0-9]{10}$/.test(phone);
                },
                message:"Invalid phone number"
            },
        },
        role:{
            type:String,
            enum:["admin","owner","customer"],
            default:"customer",
            required:true
        },
        isActive:{
            type:Boolean,
            default:true,
            required:true,
        },
        customFields: { type: Schema.Types.Mixed, default: {} },
        lastFormKey: String,
        lastFormVersion: Number,

       
    },
    {timestamps:true}
)

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", userSchema);