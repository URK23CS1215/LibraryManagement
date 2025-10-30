const Borrowal = require('../models/borrowal')
const mongoose = require("mongoose");
const Book = require("../models/book");

const getBorrowal = async (req, res) => {
    const borrowalId = req.params.id;

    Borrowal.findById(borrowalId, (err, borrowal) => {
        if (err) {
            return res.status(400).json({ success: false, err });
        }

        return res.status(200).json({
            success: true,
            borrowal
        });
    });
}

const getAllBorrowals = async (req, res) => {
    Borrowal.aggregate([{
        $lookup: {
            from: "users",
            localField: "memberId",
            foreignField: "_id",
            as: "member"
        },
    },
        {
            $unwind: "$member"
        },
        {
            $lookup: {
                from: "books",
                localField: "bookId",
                foreignField: "_id",
                as: "book"
            },
        },
        {
            $unwind: "$book"
        },]).exec((err, borrowals) => {
        if (err) {
            return res.status(400).json({success: false, err});
        }

        return res.status(200).json({
            success: true,
            borrowalsList: borrowals
        });
    })
}

const addBorrowal = async (req, res) => {
    try {
        // Validate required fields
        if (!req.body || !req.body.memberId || !req.body.bookId) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: memberId and bookId are required'
            });
        }

        // Validate ObjectId format
        if (!mongoose.Types.ObjectId.isValid(req.body.memberId) || !mongoose.Types.ObjectId.isValid(req.body.bookId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid memberId or bookId format'
            });
        }

        const newBorrowal = {
            ...req.body,
            memberId: new mongoose.Types.ObjectId(req.body.memberId),
            bookId: new mongoose.Types.ObjectId(req.body.bookId)
        };

        // Check if book exists and is available
        const book = await Book.findById(newBorrowal.bookId);
        if (!book) {
            return res.status(404).json({
                success: false,
                message: 'Book not found'
            });
        }
        if (!book.isAvailable) {
            return res.status(400).json({
                success: false,
                message: 'Book is not available for borrowing'
            });
        }

        // Create borrowal and update book status in a transaction
        const borrowal = await Borrowal.create(newBorrowal);
        await Book.findByIdAndUpdate(newBorrowal.bookId, { isAvailable: false });

        return res.status(201).json({
            success: true,
            newBorrowal: borrowal
        });
    } catch (err) {
        console.error('Error creating borrowal:', err);
        return res.status(500).json({
            success: false,
            message: 'Error creating borrowal',
            error: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
}

const updateBorrowal = async (req, res) => {
    const borrowalId = req.params.id
    const updatedBorrowal = req.body

    Borrowal.findByIdAndUpdate(borrowalId,updatedBorrowal, (err, borrowal) => {
        if (err) {
            return res.status(400).json({ success: false, err });
        }

        return res.status(200).json({
            success: true,
            updatedBorrowal: borrowal
        });
    })
}

const deleteBorrowal = async (req, res) => {
    const borrowalId = req.params.id

    Borrowal.findByIdAndDelete(borrowalId, (err, borrowal) => {
        if (err) {
            return res.status(400).json({success: false, err});
        }

        Book.findByIdAndUpdate(borrowal.bookId, {isAvailable: true}, (err, book) => {
            if (err) {
                return res.status(400).json({success: false, err});
            }

            return res.status(200).json({
                success: true,
                deletedBorrowal: borrowal
            });
        });
    })
}

module.exports = {
    getBorrowal,
    getAllBorrowals,
    addBorrowal,
    updateBorrowal,
    deleteBorrowal
}
