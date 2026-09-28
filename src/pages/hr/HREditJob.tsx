import {
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { toast } from "react-hot-toast";

import {
  getJobById,
  updateJob,
  type Job,
} from "../../services/jobService";

// =====================================================
// EDIT JOB
// =====================================================

export default function HREditJob() {
  const navigate = useNavigate();
  const { jobId } = useParams<{ jobId: string }>();

  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const [formData, setFormData] = useState({
    job_title: "",
    department: "",
    skills_required: "",
    experience_required: "",
    location: "",
    closing_date: "",
    status: "Active",
  });

  // =====================================================
  // RECOGNIZED LOCATIONS
  // =====================================================

  const validLocations: string[] = [
    "bangalore",
    "bengaluru",
    "mumbai",
    "delhi",
    "new delhi",
    "hyderabad",
    "chennai",
    "pune",
    "kolkata",
    "ahmedabad",
    "surat",
    "vadodara",
    "rajkot",
    "jaipur",
    "jodhpur",
    "udaipur",
    "lucknow",
    "kanpur",
    "noida",
    "gurgaon",
    "gurugram",
    "chandigarh",
    "indore",
    "bhopal",
    "nagpur",
    "patna",
    "kochi",
    "coimbatore",
    "mysore",
    "mysuru",
    "mangalore",
    "mangaluru",
    "visakhapatnam",
    "vijayawada",
    "bhubaneswar",
    "thiruvananthapuram",
    "goa",
    "dehradun",
    "ranchi",
    "guwahati",
    "remote",
  ];

  // =====================================================
  // LOAD JOB
  // =====================================================

  useEffect(() => {
    const loadJob = async (): Promise<void> => {
      try {
        setLoading(true);
        setError("");

        if (!jobId) {
          setError("Job ID is missing.");
          return;
        }

        const id = Number(jobId);

        if (!Number.isInteger(id) || id <= 0) {
          setError("Invalid job ID.");
          return;
        }

        const {
          data,
          error: jobError,
        } = await getJobById(id);

        if (jobError) {
          console.error(
            "Load job error:",
            jobError
          );

          setError(
            jobError.message ||
              "Unable to load job."
          );

          return;
        }

        if (!data) {
          setError("Job not found.");
          return;
        }

        const job = data as Job;

        setFormData({
          job_title: job.job_title || "",

          department:
            job.department || "",

          skills_required:
            job.skills_required || "",

          experience_required:
            job.experience_required || "",

          location:
            job.location || "",

          closing_date:
            job.closing_date || "",

          status:
            job.status === "active"
              ? "Active"
              : job.status === "closed"
                ? "Closed"
                : "Active",
        });
      } catch (err: unknown) {
        console.error(
          "Unexpected error:",
          err
        );

        setError(
          "Something went wrong while loading the job."
        );
      } finally {
        setLoading(false);
      }
    };

    void loadJob();
  }, [jobId]);

  // =====================================================
  // HANDLE INPUT
  // =====================================================

  const handleChange = (
    e: ChangeEvent<
      HTMLInputElement |
        HTMLTextAreaElement |
        HTMLSelectElement
    >
  ): void => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // =====================================================
  // VALIDATION
  // =====================================================

  const validateForm = (): boolean => {
    const jobTitle =
      formData.job_title.trim();

    const department =
      formData.department.trim();

    const skills =
      formData.skills_required.trim();

    const experience =
      formData.experience_required.trim();

    const location =
      formData.location.trim();

    const closingDate =
      formData.closing_date;

    const status =
      formData.status;

    // =================================================
    // 1. JOB TITLE
    // Letters and spaces ONLY
    // =================================================

    if (!jobTitle) {
      toast.error(
        "Please enter the job title."
      );
      return false;
    }

    if (jobTitle.length < 2) {
      toast.error(
        "Job title must contain at least 2 characters."
      );
      return false;
    }

    if (jobTitle.length > 100) {
      toast.error(
        "Job title cannot exceed 100 characters."
      );
      return false;
    }

    if (
      !/^[A-Za-z]+(?:\s+[A-Za-z]+)*$/.test(
        jobTitle
      )
    ) {
      toast.error(
        "Job title can contain letters and spaces only."
      );
      return false;
    }

    // =================================================
    // 2. DEPARTMENT
    // Letters and spaces ONLY
    // =================================================

    if (!department) {
      toast.error(
        "Please enter the department."
      );
      return false;
    }

    if (department.length < 2) {
      toast.error(
        "Department must contain at least 2 characters."
      );
      return false;
    }

    if (department.length > 100) {
      toast.error(
        "Department cannot exceed 100 characters."
      );
      return false;
    }

    if (
      !/^[A-Za-z]+(?:\s+[A-Za-z]+)*$/.test(
        department
      )
    ) {
      toast.error(
        "Department can contain letters and spaces only."
      );
      return false;
    }

    // =================================================
    // 3. SKILLS
    // Skills can be from ANY field
    // =================================================

    if (!skills) {
      toast.error(
        "Please enter at least one skill."
      );
      return false;
    }

    if (skills.length > 500) {
      toast.error(
        "Skills cannot exceed 500 characters."
      );
      return false;
    }

    /*
      Skills are entered like:

      React, JavaScript, TypeScript

      Accounting, Excel, Tally

      Photoshop, Graphic Design

      AutoCAD, Engineering

      Nursing, Patient Care

      Digital Marketing, SEO

      Communication, Leadership

      Therefore we DO NOT use a fixed skill list.

      A skill:
      - must contain at least one letter
      - cannot be only numbers
      - cannot be only symbols
      - cannot be empty
    */

    const enteredSkills: string[] =
      skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean);

    if (
      enteredSkills.length === 0
    ) {
      toast.error(
        "Please enter at least one skill."
      );
      return false;
    }

    for (const skill of enteredSkills) {
      if (skill.length < 2) {
        toast.error(
          `Invalid skill "${skill}".`
        );
        return false;
      }

      if (skill.length > 100) {
        toast.error(
          `Skill "${skill}" is too long.`
        );
        return false;
      }

      // Must contain at least one alphabet
      if (!/[A-Za-z]/.test(skill)) {
        toast.error(
          `"${skill}" is not a valid skill.`
        );
        return false;
      }

      // Reject only-numbers input
      if (/^\d+$/.test(skill)) {
        toast.error(
          `"${skill}" cannot be a skill.`
        );
        return false;
      }

      // Reject symbols-only input
      if (
        !/[A-Za-z0-9]/.test(skill)
      ) {
        toast.error(
          `"${skill}" is not a valid skill.`
        );
        return false;
      }
    }

    // Check duplicate skills
    const normalizedSkills =
      enteredSkills.map((skill) =>
        skill.toLowerCase()
      );

    const uniqueSkills =
      new Set(normalizedSkills);

    if (
      uniqueSkills.size !==
      normalizedSkills.length
    ) {
      toast.error(
        "Please do not enter the same skill more than once."
      );
      return false;
    }

    // =================================================
    // 4. EXPERIENCE
    // =================================================

    if (!experience) {
      toast.error(
        "Please enter the required experience."
      );
      return false;
    }

    if (experience.length > 50) {
      toast.error(
        "Experience requirement is too long."
      );
      return false;
    }

    const normalizedExperience =
      experience
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();

    // Fresher
    if (
      normalizedExperience ===
        "fresher" ||
      normalizedExperience ===
        "entry level" ||
      normalizedExperience ===
        "entry-level"
    ) {
      // Valid
    } else {
      // Examples:
      // 1
      // 2
      // 6 years
      // 10 years
      // 1-2
      // 1-2 years
      // 2 - 5 years
      // 5+ years
      // 5+ yrs

      const rangeMatch =
        normalizedExperience.match(
          /^(\d+)\s*-\s*(\d+)(?:\s*(?:years?|yrs?))?$/
        );

      const plusMatch =
        normalizedExperience.match(
          /^(\d+)\s*\+\s*(?:years?|yrs?)?$/
        );

      const singleMatch =
        normalizedExperience.match(
          /^(\d+)(?:\s*(?:years?|yrs?))?$/
        );

      if (rangeMatch) {
        const minimum =
          Number(rangeMatch[1]);

        const maximum =
          Number(rangeMatch[2]);

        if (
          minimum > 50 ||
          maximum > 50
        ) {
          toast.error(
            "Please enter a realistic experience requirement."
          );
          return false;
        }

        if (
          minimum > maximum
        ) {
          toast.error(
            "Minimum experience cannot be greater than maximum experience."
          );
          return false;
        }
      } else if (plusMatch) {
        const years =
          Number(plusMatch[1]);

        if (years > 50) {
          toast.error(
            "Please enter a realistic experience requirement."
          );
          return false;
        }
      } else if (singleMatch) {
        const years =
          Number(singleMatch[1]);

        if (years > 50) {
          toast.error(
            "Please enter a realistic experience requirement."
          );
          return false;
        }
      } else {
        toast.error(
          "Enter experience like Fresher, 1-2, 6 years, 10 years, or 5+ years."
        );
        return false;
      }
    }

    // =================================================
    // 5. LOCATION
    // Letters and spaces ONLY
    // AND recognized location
    // =================================================

    if (!location) {
      toast.error(
        "Please enter the job location."
      );
      return false;
    }

    if (location.length < 2) {
      toast.error(
        "Location must contain at least 2 characters."
      );
      return false;
    }

    if (location.length > 150) {
      toast.error(
        "Location cannot exceed 150 characters."
      );
      return false;
    }

    if (
      !/^[A-Za-z]+(?:\s+[A-Za-z]+)*$/.test(
        location
      )
    ) {
      toast.error(
        "Location can contain letters and spaces only."
      );
      return false;
    }

    const normalizedLocation =
      location.toLowerCase();

    if (
      !validLocations.includes(
        normalizedLocation
      )
    ) {
      toast.error(
        "Please enter a recognized location."
      );
      return false;
    }

    // =================================================
    // 6. CLOSING DATE
    // Cannot be in the past
    // =================================================

    if (!closingDate) {
      toast.error(
        "Please select a closing date."
      );
      return false;
    }

    const selectedClosingDate =
      new Date(
        `${closingDate}T00:00:00`
      );

    if (
      Number.isNaN(
        selectedClosingDate.getTime()
      )
    ) {
      toast.error(
        "Please select a valid closing date."
      );
      return false;
    }

    const today = new Date();

    today.setHours(
      0,
      0,
      0,
      0
    );

    if (
      selectedClosingDate < today
    ) {
      toast.error(
        "Closing date cannot be in the past."
      );
      return false;
    }

    // =================================================
    // 7. STATUS
    // Active or Closed ONLY
    // =================================================

    if (
      status !== "Active" &&
      status !== "Closed"
    ) {
      toast.error(
        "Status must be Active or Closed."
      );
      return false;
    }

    return true;
  };

  // =====================================================
  // SAVE
  // =====================================================

  const handleSubmit = async (
    e: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    if (!jobId) {
      toast.error(
        "Job ID is missing."
      );
      return;
    }

    const id = Number(jobId);

    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      toast.error(
        "Invalid job ID."
      );
      return;
    }

    try {
      setSaving(true);

      const databaseStatus =
        formData.status === "Active"
          ? "active"
          : "closed";

      const updatedJob = {
        job_title:
          formData.job_title.trim(),

        department:
          formData.department.trim(),

        skills_required:
          formData.skills_required.trim(),

        experience_required:
          formData.experience_required.trim(),

        location:
          formData.location.trim(),

        closing_date:
          formData.closing_date,

        status:
          databaseStatus,
      };

      const {
        data,
        error: updateError,
      } = await updateJob(
        id,
        updatedJob
      );

      if (updateError) {
        console.error(
          "Update job error:",
          updateError
        );

        toast.error(
          updateError.message ||
            "Failed to update job."
        );

        return;
      }

      console.log(
        "Updated job:",
        data
      );

      toast.success(
        "Job updated successfully!"
      );

      navigate(
        `/hr/jobs/${id}`
      );
    } catch (err: unknown) {
      console.error(
        "Unexpected update error:",
        err
      );

      toast.error(
        err instanceof Error
          ? err.message
          : "Something went wrong while updating the job."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] text-white flex items-center justify-center">

        <div className="text-center">

          <div className="w-10 h-10 border-4 border-slate-700 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />

          <p className="text-slate-400">
            Loading job...
          </p>

        </div>

      </div>
    );
  }

  // =====================================================
  // ERROR
  // =====================================================

  if (error) {
    return (
      <div className="min-h-screen bg-[#020617] text-white px-4 py-10">

        <div className="max-w-3xl mx-auto">

          <button
            type="button"
            onClick={() =>
              navigate("/hr/jobs")
            }
            className="flex items-center gap-2 text-slate-400 hover:text-white mb-8"
          >
            <ArrowLeft size={18} />
            Back to Jobs
          </button>

          <div className="bg-[#111827] border border-red-500/30 rounded-2xl p-8 text-center">

            <h1 className="text-xl font-semibold">
              Unable to load job
            </h1>

            <p className="text-red-400 mt-2">
              {error}
            </p>

          </div>

        </div>

      </div>
    );
  }

  // =====================================================
  // FORM
  // =====================================================

  return (
    <div className="min-h-screen bg-[#020617] text-white px-4 py-10">

      <div className="max-w-3xl mx-auto">

        {/* BACK */}

        <button
          type="button"
          onClick={() =>
            navigate(
              `/hr/jobs/${jobId}`
            )
          }
          className="flex items-center gap-2 text-slate-400 hover:text-white mb-8 transition"
        >
          <ArrowLeft size={18} />
          Back to Job Details
        </button>

        {/* HEADER */}

        <div className="mb-8">

          <h1 className="text-3xl font-bold">
            Edit Job
          </h1>

          <p className="text-slate-400 mt-2">
            Update the recruitment job details.
          </p>

        </div>

        {/* FORM CARD */}

        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-6 md:p-8">

          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6"
          >

            {/* JOB TITLE */}

            <div>

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Job Title
              </label>

              <input
                type="text"
                name="job_title"
                value={formData.job_title}
                onChange={handleChange}
                placeholder="e.g. React Developer"
                className="w-full px-4 py-3 rounded-lg bg-[#020617] border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

            </div>

            {/* DEPARTMENT */}

            <div>

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Department
              </label>

              <input
                type="text"
                name="department"
                value={formData.department}
                onChange={handleChange}
                placeholder="e.g. IT"
                className="w-full px-4 py-3 rounded-lg bg-[#020617] border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

            </div>

            {/* SKILLS */}

            <div>

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Skills Required
              </label>

              <textarea
                name="skills_required"
                value={formData.skills_required}
                onChange={handleChange}
                rows={4}
                placeholder="e.g. React, JavaScript, TypeScript"
                className="w-full px-4 py-3 rounded-lg bg-[#020617] border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />

            </div>

            {/* EXPERIENCE */}

            <div>

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Experience Required
              </label>

              <input
                type="text"
                name="experience_required"
                value={
                  formData.experience_required
                }
                onChange={handleChange}
                placeholder="e.g. Fresher or 1-2 Years"
                className="w-full px-4 py-3 rounded-lg bg-[#020617] border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

            </div>

            {/* LOCATION */}

            <div>

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Location
              </label>

              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g. Bangalore"
                className="w-full px-4 py-3 rounded-lg bg-[#020617] border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

            </div>

            {/* CLOSING DATE */}

            <div>

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Closing Date
              </label>

              <input
                type="date"
                name="closing_date"
                value={formData.closing_date}
                onChange={handleChange}
                min={
                  new Date()
                    .toISOString()
                    .split("T")[0]
                }
                className="w-full px-4 py-3 rounded-lg bg-white text-slate-900 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

            </div>

            {/* STATUS */}

            <div>

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Status
              </label>

              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-lg bg-[#020617] border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >

                <option value="Active">
                  Active
                </option>

                <option value="Closed">
                  Closed
                </option>

              </select>

            </div>

            {/* BUTTONS */}

            <div className="pt-4 flex flex-col sm:flex-row gap-3">

              <button
                type="submit"
                disabled={saving}
                className="flex-1 flex items-center justify-center gap-2 py-3 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
              >

                <Save size={18} />

                {saving
                  ? "Saving Changes..."
                  : "Save Changes"}

              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  navigate(
                    `/hr/jobs/${jobId}`
                  )
                }
                className="sm:w-auto px-5 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold transition"
              >
                Cancel
              </button>

            </div>

          </form>

        </div>

      </div>

    </div>
  );
}