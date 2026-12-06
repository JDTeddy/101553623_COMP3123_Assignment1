const express = require("express");
const authenticateToken = require("../middleware/auth");
const employeeController = require("../controllers/employee");
const validate = require("../middleware/validate");
const { uploadProfilePicture } = require("../middleware/upload");
const {
  createEmployeeRules, updateEmployeeRules, eidParamRule, eidQueryRule, searchRules,
} = require("../validators/employee");

const routes = express.Router();

// every employee route below now requires a valid JWT
routes.use(authenticateToken);
routes.get("/employees", employeeController.getAllEmployees);

// "search" MUST be declared before "/employees/:eid", otherwise "search" would be treated as an eid
routes.get("/employees/search", searchRules, validate, employeeController.searchEmployees);

routes.post("/employees", uploadProfilePicture, createEmployeeRules, validate, employeeController.createEmployee);
routes.get("/employees/:eid", eidParamRule, validate, employeeController.getEmployeeById);
routes.put("/employees/:eid", uploadProfilePicture, eidParamRule, updateEmployeeRules, validate, employeeController.updateEmployee);
routes.delete("/employees", eidQueryRule, validate, employeeController.deleteEmployee); // ?eid=xxx

module.exports = routes;