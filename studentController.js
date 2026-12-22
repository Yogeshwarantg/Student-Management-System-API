const mongoose = require("mongoose");
const Student = require("../models/Student");
const successResponse = require("../utils/response");

// GET ALL STUDENTS

const getAllStudents = async (req, res, next) => {
    try {
        const students = await Student.find();
        return successResponse(
            res,
            200,
            "Student fetched successfully",
            students
        );
    }
    catch (error) {
        next(error);
    }
};


//GET STUDENT BY ID 

const getStudentById = async (req, res, next) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        const student = await Student.findById(id);


        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student Not Found"
            });
        }
        else {
            return successResponse(
                res,
                200,
                "Students fetched successfully",
                student
            );
        }
    }
    catch (error) {
        next(error);
    }
};

// SEARCH STUDENT

const searchStudents = async (req, res) => {
    try {
        const search = req.query.name;

        const page = parseInt(req.query.page) || 1
        const limit = parseInt(req.query.limit) || 5

        const skip = (page - 1) * limit

        const students = await Student.find({
            name: {
                $regex: search,
                $options: "i"
            }
        })

            .skip(skip)
            .limit(limit)

        const totalStudents = await Student.countDocuments({
            name: { $regex: search, $options: 'i' }
        })

        return res.status(200).json({
            success: true,
            currentPage: page,
            totalPages: Math.ceil(totalStudents / limit),
            totalStudents,
            data: students
        })
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// ADD STUDENT

const addStudent = async (req, res, next) => {
    try {
        const student = new Student({
            name: req.body.name,
            email: req.body.email,
            age: req.body.age,
            department: req.body.department
        });

        const saveStudent = await student.save();
        return successResponse(
            res,
            201,
            "Student Added Successfully",
            saveStudent
        );
    }
    catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Email Already Exists"
            });
        }
        if (error.name === "ValidationError") {
            const messages = Object.values(error.errors).map(err => err.message);

            return res.status(400).json({
                success: false,
                message: messages.join(", ")
            });
        }

        next(error);

    }
};

//UPDATE STUDENTS

const updateStudent = async (req, res, next) => {
    try {
        const { id } = req.params;                         // url la irukkura id ah edukum

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        const student = await Student.findByIdAndUpdate(
            id,
            req.body,
            { new: true }
        );

        if (!student) {
            res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }
        else {
            return successResponse(
                res,
                200,
                "Student updated successfully",
                student
            );
        }

    }
    catch (error) {
        next(error);
    }
};


//DELETE STUDENT

const deleteStudent = async (req, res, next) => {
    try {

        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID"
            });
        }

        const student = await Student.findByIdAndDelete(id);

        if (!student) {
            res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }
        else {
            return successResponse(
                res,
                200,
                "Student deleted successfully"
            );
        }
    }
    catch (error) {
        next(error);
    }
};

// FILTER STUDENTS BASED ON DEPARTMENT

const filterStudents = async (req, res, next) => {
    try {
        const { department } = req.query;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 5;
        const skip = (page - 1) * limit;

        if (!department) {
            return res.status(400).json({
                success: true,
                message: "Please provide department"
            });
        }

        const filter = {
            department: {
                $regex: `^${department}$`,
                $options: "i"
            }
        };

        const students = await Student.find(filter)
            .skip(skip)
            .limit(limit);

        const totalStudents = await Student.countDocuments(filter);

        if (totalStudents === 0) {
            return res.status(404).json({
                success: false,
                message: "No students found in this department",
                data: []
            });
        }

        return res.status(200).json({
            success: true,
            message: "Student filtered successfully",
            currentPage: page,
            totalPages: Math.ceil(totalStudents / limit),
            totalStudents,
            data: students
        });
    } catch (error) {
        return res.status(500).json({
            message: error.message
        })
        next(error);
    }
};

// PAGINATION 
const getPaginatedStudents = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;

        if (page < 1 || limit < 1 || limit > 100 || !Number.isInteger(page) || !Number.isInteger(limit)) {
            return res.status(400).json({
                success: false,
                message: "Invalid page or Invalid limit"
            });
        }

        const skip = (page - 1) * limit;

        const students = await Student.find().skip(skip).limit(limit);

        const totalStudents = await Student.countDocuments();

        return res.status(200).json({
            success: true,
            currentPage: page,
            totalPages: Math.ceil(totalStudents / limit),
            totalStudents: totalStudents,
            data: students
        });

    } catch (error) {
        next(error);
        return res.status(500).json({ message: error.message })

    }
};


// SORTING
const sortStudents = async (req, res, next) => {
    try {
        const { sortBy, order } = req.query;

        const allowedFields = ["name", "age", "department"];

        if (!allowedFields.includes(sortBy)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sortinng field. Use name, age or department"
            });
        }

        if (!["asc", "desc"].includes(order)) {
            return res.status(400).json({
                success: false,
                message: "Order must be asc or desc"
            });
        }

        const page = parseInt(req.query.page) || 1
        const limit = parseInt(req.query.limit) || 5
        const skip = (page - 1) * limit

        const sortOrder = order === "asc" ? 1 : -1;

        const totalStudents = await Student.countDocuments()

        const students = await Student.find()
            .collation({
                locale: "en",            // en na english sorting rule 
                strength: 2             // strength 2 na capital and small letter difference ignore pannum
            })
            .sort({
                [sortBy]: sortOrder
            })
            .skip(skip)
            .limit(limit)

        return res.status(200).json({
            success: true,
            totalStudents,
            totalPages: Math.ceil(totalStudents / limit),
            message: "Students sorted successfully",
            data: students
        });

    } catch (error) {
        next(error)
    }
};



module.exports = {
    getAllStudents,
    getStudentById,
    searchStudents,
    addStudent,
    updateStudent,
    deleteStudent,
    filterStudents,
    getPaginatedStudents,
    sortStudents
};