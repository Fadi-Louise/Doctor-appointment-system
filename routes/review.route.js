const express = require('express');

const router = express.Router();

const {
    getAllReviews,
    getReviewById,
    getReviewsByDoctorId,
    getReviewsByPatientId,
    getReviewsByDoctorIdAndPatientId,
    getReviewsByRating,
    createReview,
    updateReview,
    deleteReview
} = require("../services/review.services");

const reviewValidator = require("../validators/reviewValidator");

const { requireRole, requireOwner, requireReviewAuthor, idFrom } = require("../utils/authMiddleware");

// Getters routes
router.get("/", requireRole(), getAllReviews);

router.get("/id/:id", getReviewById);

router.get("/doctor/:doctor_id", getReviewsByDoctorId);

router.get("/patient/:patient_id", requireOwner(['patient', req => req.params.patient_id]), getReviewsByPatientId);

router.get("/doctor/:doctor_id/patient/:patient_id", getReviewsByDoctorIdAndPatientId);

router.get("/rating/:rating", getReviewsByRating);

// Create, update, delete routes

router.post("/createReview", requireOwner(['patient', req => req.body.patient_id]), reviewValidator, createReview);
router.get("/createReview", requireRole('patient'), (req, res) => {
    res.render("createReview");
});

router.post("/updateReview", requireReviewAuthor, reviewValidator, updateReview);
router.get("/updateReview/:id", requireReviewAuthor, (req, res) => {
    res.render("updateReview", { id: req.params.id });
});

router.put("/id/:id", requireReviewAuthor, reviewValidator, updateReview);

router.delete("/id/:id", requireReviewAuthor, deleteReview);
router.post("/deleteReview/:id", requireReviewAuthor, deleteReview);
module.exports = router;
module.exports = router;