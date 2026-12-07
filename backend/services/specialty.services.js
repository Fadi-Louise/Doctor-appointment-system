const Specialty = require('../models/specialty');

const getAllSpecialties = async (req, res) => {
    try {
      const specialties = await Specialty.findAll({ order: [['name', 'ASC']] });
      res.status(200).json(specialties);
    } catch (error) {
      console.error(error);
      if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
  };

const getSpecialtyById = async (req, res) => {
    const id = req.params.id;
    try {
        const specialty = await Specialty.findByPk(id);
        if (specialty) {
            res.status(200).json(specialty);
        }
        else {
            return res.status(404).json({ message: 'Specialty not found' });
        }
    }
    catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
}

const getSpecialtyByName = async (req, res) => {
    const name = req.params.name;
    try {
        const specialty = await Specialty.findOne({ where: { name: name } });
        if (specialty) {
            res.status(200).json(specialty);
        }
        else {
            return res.status(404).json({ message: 'Specialty not found' });
        }
    }
    catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
}

const createSpecialty = async (req, res) => {
    const name = req.body.name.trim();
    const name_ar = typeof req.body.name_ar === 'string' && req.body.name_ar.trim() ? req.body.name_ar.trim().slice(0, 255) : null;

    try {
        const existing = await Specialty.findOne({ where: { name } });
        if (existing) {
            return res.status(409).json({ error: 'Specialty already exists' });
        }
        const createdSpecialty = await Specialty.create({ name, name_ar });
        res.status(201).json(createdSpecialty.toJSON());
    }
    catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
}

const updateSpecialty = async (req, res) => {
    const id = req.body.id;
    const name = req.body.name;
    try {
        const updatedSpecialty = await Specialty.findByPk(id);
        if (updatedSpecialty) {
            updatedSpecialty.name = name;
            if (typeof req.body.name_ar === 'string') updatedSpecialty.name_ar = req.body.name_ar.trim().slice(0, 255) || null;
            await updatedSpecialty.save();
            res.status(200).json(updatedSpecialty.toJSON());
        }
        else {
            return res.status(404).json({ message: 'Specialty not found' });
        }
    }
    catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
    }
}

const deleteSpecialty = async (req, res) => {
    try {
        const id = req.params.id;
        const specialty = await Specialty.findByPk(id);
    
        if (!specialty) {
          return res.status(404).json({ error: 'Specialty not found' });
        }
        else{
            await specialty.destroy();
            res.status(200).json({ message: 'Specialty deleted successfully' });
        }    
      } catch (error) {
        console.error(error);
        if (!res.headersSent) res.status(500).json({ error: 'Internal server error' });
      }
}

module.exports = {
    getAllSpecialties,
    getSpecialtyById,
    getSpecialtyByName,
    createSpecialty,
    updateSpecialty,
    deleteSpecialty,
};