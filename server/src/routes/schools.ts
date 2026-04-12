import { Router } from "express";
import { getSchoolEmailExample, getUSUniversities } from "../auth/schools";

export const schoolsRouter = Router();

// ---------------------------------------------------------------------------
// GET /api/schools/us
// Returns all US universities for the login form datalist.
// Response: { schools: { name: string; domainExample: string }[] }
// ---------------------------------------------------------------------------

schoolsRouter.get("/us", (_req, res) => {
  const schools = getUSUniversities().map((school) => ({
    name: school.name,
    domainExample: getSchoolEmailExample(school.name),
  }));

  res.json({ schools });
});
