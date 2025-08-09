import express from 'express';
const app = express();

import { z } from 'zod';
import bcrypt from 'bcrypt';

import mongoose from 'mongoose';
import dotenv from 'dotenv';

import { User } from './db';
dotenv.config();

import jwt from 'jsonwebtoken';
import cors from 'cors';
import { verifyToken } from './middleware';

app.use(cors())
app.use(express.json())

const signupSchema = z.object({
    username: z.string().min(3),
    email: z.string().email(),
    password: z.string().min(3)
});

app.post('/signup', async (req, res) => {
    const parseResult = signupSchema.safeParse(req.body);

    if (!parseResult.success) {
        return res.status(400).json({
            errors: "All fiels required"
        })
    }
    
    const { username, email, password } = parseResult.data;

    const hashedPassword = await bcrypt.hash(password, 5);

    const newUser = await User.create({
        username,
        email,
        password: hashedPassword
    });

    res.json({
        message: "Signup sucesss",
        user: { username: newUser.username, email: newUser.email }
    })
})

app.post('/signin', async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
        return res.status(400).json({
            error: "User not found"
        });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password!);
    if (!isPasswordValid) {
        return res.status(400).json({ error: "Invalid password" });
    }

    const token = jwt.sign({
        userId: user._id
    }, process.env.JWT_SECRET!)

    res.json({
        message: "Signin sucess",
        token
    });
})

app.get('/home', verifyToken, (req, res) => {
    //@ts-ignore
    res.json({ message: "Welcome!" });
})

async function main() {
    try {
        await mongoose.connect(process.env.MONGO_URI!);
        app.listen(3000, () => {
            console.log("Port is listing on 3000")
        });
    } catch (e) {
        console.log("DB connection error")
    }
}

main()
