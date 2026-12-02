import dotenv from "dotenv";
import {FormDefinition} from "../models/FormDefinition";
import connectDb from "../config/database";

dotenv.config();

async function seedForm(){
    try{
        await connectDb();

        const formData  ={
            formKey:"restaurant_onboard",
            version:1,
            isActive:true,
            targetEntity:"restaurant",
            allowedRoles:["owner"],
            fields:[
                {
                    key:"name",
                    type:"text",
                    label:"Restaurant name",
                    required:true,
                    section:"Basic details",
                    order:1,
                    minLength:2,
                    maxLength:80
                },
                {
                    key:"description",
                    type:"textarea",
                    label:"Description",
                    section:"Basic details",
                    order:2,
                    maxLength:500
                },
                {
                    key:"foodTypes",
                    type:"multi-select",
                    label:"Food types served",
                    helpText:"Select everything your restaurant serves.",
                    required:true,
                    options:[
                        {label:"Veg",value:"veg"},
                        {label:"Non-veg",value:"non-veg"},
                        {label:"Seafood",value:"seafood"},
                        {label:"Eggetarian",value:"eggetarian"},
                        {label:"Vegan",value:"vegan"},
                        {label:"Jain",value:"jain"},
                        {label:"Halal",value:"halal"}
                    ],
                    section:"Basic details",
                    order:3
                },
                {
                    key:"cuisineIds",
                    type:"multi-select",
                    label:"Cuisines served",
                    optionsSource:"cuisines",
                    section:"Basic details",
                    order:4
                },
                {
                    key:"phone",
                    type:"tel",
                    label:"Phone",
                    required:true,
                    pattern:"^[0-9]{10}$",
                    section:"Contact",
                    order:5,
                    errorMessage:"Phone must be exactly 10 digits"
                },
                {
                    key:"email",
                    type:"email",
                    label:"Email",
                    pattern:"^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$",
                    section:"Contact",
                    order:6,    
                    errorMessage:"Enter a valid email address"
                },
                {
                    key:"addressLine",
                    type:"text",
                    label:"Address line",
                    required:true,
                    section:"Address",
                    order:7
                },
                {
                    key:"city",
                    type:"text",
                    label:"City",
                    required:true,
                    section:"Address",
                    order:8
                },
                {
                    key:"state",
                    type:"text",
                    label:"State",
                    section:"Address",
                    order:9
                },
                {
                    key:"pincode",
                    type:"text",
                    label:"Pincode",
                    required:true,
                    pattern:"^[0-9]{6}$",
                    section:"Address",
                    order:10,
                    errorMessage:"Pincode must be exactly 6 digits"
                },
                {
                    key:"openingTime",
                    type:"time",
                    label:"Opening time",
                    section:"Timing & pricing",
                    order:11
                },
                {
                    key:"closingTime",
                    type:"time",
                    label:"Closing time",
                    section:"Timing & pricing",
                    order:12
                },
                {
                    key:"avgCostForTwo",            
                    type:"number",
                    label:"Average cost for two (₹)",
                    min:0,
                    section:"Timing & pricing",
                    order:13
                },
                {
                    key:"deliveryAvailable",
                    type:"checkbox",
                    label:"Delivery available",
                    defaultValue:true,
                    section:"Timing & pricing",
                    order:14
                },
                {
                    key:"pickupAvailable",
                    type:"checkbox",
                    label:"Pickup available",
                    defaultValue:true,
                    section:"Timing & pricing",
                    order:15
                },
                {
                    key:"logo",
                    type:"image",
                    label:"Logo",
                    required:true,
                    helpText:"Square image works best. JPG, PNG or WebP, up to 2 MB.",
                    section:"Images",
                    order:16
                },
                {
                    key:"coverImage",
                    type:"image",
                    label:"Cover image",
                    helpText:"Shown at the top of your restaurant page.",
                    section:"Images",
                    order:17
                },
                {
                    key:"gallery",
                    type:"images",
                    label:"Gallery",
                    max:5,
                    helpText:"Up to 5 photos of your food or place.",
                    section:"Images",
                    order:18
                },
                {
                    key:"termsAndConditions",
                    type:"checkbox",
                    label:"I agree to the terms and conditions",
                    required:true,
                    section:"Legal",
                    order:19
                }
            ],
            createdAt:new Date(),
            updatedAt:new Date()
        };

       const result  = await FormDefinition.findOneAndUpdate(
        {formKey:formData.formKey,version:formData.version},
        formData,
        {upsert:true,new:true}
       );

       if(result){
        console.log(`Form ${formData.formKey} version ${formData.version} seeded successfully`);
       }else{
        console.log(`Form ${formData.formKey} version ${formData.version} already exists`);
       }
       process.exit(0);
    }catch(error){
        console.error("Error seeding form:",error);
        process.exit(1);
    }
}

seedForm();