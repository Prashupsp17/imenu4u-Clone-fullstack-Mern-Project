import {Router} from "express";
import {getFormDefinition} from "../controllers/formController";

const router = Router();

router.get("/:formKey",getFormDefinition);

export default router;