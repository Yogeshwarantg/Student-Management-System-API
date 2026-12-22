const User = require("../models/User");

const bcrypt = require("bcrypt");

const jwt = require("jsonwebtoken");

const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {                    // CHECK ALL THE FIELDS
            return res.status(400).json({ message: "Name, Email, Password are Required" });
        }

        // CHECK EXISTING USER

        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(400).json({ message: "Email already Registered" });
        }

        // HASH PASSWORD 

        const hashedPassword = await bcrypt.hash(password, 10);

        //CREATE USER

        const user = new User({
            name,
            email,
            password: hashedPassword
        });

        const savedUser = await user.save();

        res.status(200).json({
            message: "User Registered Successfully",
            user: {
                id: savedUser._id,
                name: savedUser.name,
                email: savedUser.email
            }
        });
    }
    catch (error) {
        res.status(500).json({ message: "Error Registering User" });
    }
};

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Email and Password are required" });
        }

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);

        if (!isPasswordCorrect) {
            return res.status(401).json({ message: "Invalid email or password" });
        }
        const token = jwt.sign({
            id: user._id,
            email: user.email,
            role: user.role
        },
            process.env.JWT_SECRET,
            {
                expiresIn: "2h"
            }

        );
        {
            res.json({
                message: "Login Successfully",
                token: token,
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email
                }
            });
        }
    }
    catch (error) {
        return res.status(500).json({
            message: "Error logging in"
        });
    }
};



module.exports = { registerUser, loginUser };