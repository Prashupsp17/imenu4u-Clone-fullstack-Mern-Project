import { Request, Response } from "express";
import { FormDefinition } from "../models/FormDefinition";

export const getFormDefinition = async (req: Request, res: Response) => {
    try {
        const { formKey } = req.params;

        const form = await FormDefinition.findOne({
            formKey, isActive: true
        }).sort({ version: -1 });

        if (!form) {
            return res.status(404).json({
                success: false,
                message: "Form not found"
            })
        }

        return res.status(200).json({
            success: true,
            message: "Form definition fetched successfully",
            data: form,
        })
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}