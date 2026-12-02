import jwt from 'jsonwebtoken';

export function generateToken(userId:string,role:string):string{
    const secret  = process.env.JWT_SECRET;
    if(!secret){
        throw new Error('JWT_SECRET is not set');
    }
    return jwt.sign({userId,role},secret,{expiresIn:'7d'});
}

export function verifyToken(token:string):{userId:string,role:string}{
    const secret  = process.env.JWT_SECRET;
    if(!secret){
        throw new Error('JWT_SECRET is not set');
    }
    return jwt.verify(token,secret) as {userId:string,role:string};
}