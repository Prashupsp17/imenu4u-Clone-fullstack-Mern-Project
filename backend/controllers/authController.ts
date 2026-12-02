import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { User } from "../models/User";
import { validatePassword } from "../utils/validatePassword";
import { generateToken } from "../utils/token";
import { AuthRequest } from "../middleware/auth";

export const registerMerchant = async (req: Request, res: Response) => {
    try {
        const { name, email, password, confirmPassword, phone } = req.body;

        if (!name || !email || !password || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "All fields are required",
            });
        }

        const passwordError = validatePassword(password);
        if (passwordError) {
            return res.status(400).json({
                success: false,
                message: passwordError,
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Password and confirm password do not match",
            });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "User already exists",
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            name,
            email,
            passwordHash,
            phone,
            role: "owner",
        });

        const token = generateToken(newUser._id.toString(), newUser.role);
        res.cookie("token",token ,{
            httpOnly:true,
            maxAge:7*24*60*60*1000,
            secure:process.env.NODE_ENV === "production",
            sameSite:"lax"
        })
        return res.status(201).json({
            success: true,
            message: "Merchant registered successfully",
            data: {
                token,
                user: {
                    _id: newUser._id,
                    name: newUser.name,
                    email: newUser.email,
                    phone: newUser.phone,
                    role: "restaurant_owner",
                },
            },
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export const loginMerchant = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            })
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            })
        }

        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            })
        }

        // owner, customer and employee (admin) all log in here;
        // the frontend login page checks the role

        const token = generateToken(user._id.toString(),user.role);
        res.cookie("token",token ,{
            httpOnly:true,
            maxAge:7*24*60*60*1000,
            secure:process.env.NODE_ENV === "production",
            sameSite:"lax"
        })
        return res.status(200)
        .json({
            success:true,
            message:"Login successful",
          data:{
            token,
            user:{
                _id:user._id,
                name:user.name,
                email:user.email,
                phone:user.phone,
                role:user.role
            }
          }
        })
       
        }catch (error) {
            return res.status(500).json({
                success: false,
                message: "Internal server error"
            })
        }
    }


const setAuthCookie = (res: Response, token: string) => {
    res.cookie("token", token, {
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
    });
};

export const registerCustomer = async (req: Request, res: Response) => {
    try {
        const { name, email, password, phone } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: "Name, email and password are required" });
        }

        const passwordError = validatePassword(password);
        if (passwordError) {
            return res.status(400).json({ success: false, message: passwordError });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ success: false, message: "User already exists" });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const newUser = await User.create({ name, email, passwordHash, phone, role: "customer" });

        const token = generateToken(newUser._id.toString(), newUser.role);
        setAuthCookie(res, token);
        return res.status(201).json({
            success: true,
            message: "Customer registered successfully",
            data: {
                token,
                user: { _id: newUser._id, name: newUser.name, email: newUser.email, phone: newUser.phone, role: newUser.role },
            },
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// Who is logged in? (the frontend calls this on every page load)
export const getMe = async (req: AuthRequest, res: Response) => {
    try {
        const user = await User.findById(req.userId).select("-passwordHash");
        if (!user || !user.isActive) {
            return res.status(401).json({ success: false, message: "Not signed in" });
        }
        return res.status(200).json({
            success: true,
            data: { _id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const logout = (req: Request, res: Response) => {
    res.clearCookie("token");
    return res.status(200).json({ success: true, message: "Logged out" });
};