import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  ArrowLeft,
  Briefcase,
  Sparkles,
  LogOut,
  Save,
} from "lucide-react";
import toast from "react-hot-toast";

export default function HRCreateJob() {
  const navigate = useNavigate();

  const [jobTitle, setJobTitle] = useState<string>("");
  const [department, setDepartment] = useState<string>("");
  const [skillsRequired, setSkillsRequired] = useState<string>("");
  const [experienceRequired, setExperienceRequired] =
    useState<string>("");
  const [location, setLocation] = useState<string>("");
  const [closingDate, setClosingDate] = useState<string>("");

  const [loading, setLoading] = useState<boolean>(false);

  // =====================================================
  // VALIDATION HELPERS
  // =====================================================

  // Job title and department:
  // letters and spaces only.
  const lettersAndSpacesOnly =
    /^[A-Za-z]+(?:\s+[A-Za-z]+)*$/;

  // Locations recognized by the application.
  // The user may enter them in any capitalization.
  const validLocations = new Set<string>([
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
    "thirssur",
    "thrissur",
    "remote",
  ]);

  // =====================================================
  // SKILL VALIDATION
  // =====================================================
  //
  // Skills can belong to ANY field.
  // Therefore, there is deliberately NO fixed skill list.
  //
  // Each skill must:
  // - contain letters or numbers
  // - be at least 2 characters
  // - not contain only symbols
  // - not contain invalid characters
  // - not be duplicated
  //
  // This allows skills such as:
  // React
  // Java
  // Python
  // Nursing
  // Accounting
  // Photoshop
  // Communication
  // Leadership
  // AutoCAD
  // AWS
  // SQL
  // Machine Learning
  // Digital Marketing
  // etc.

  const validateSkills = (
    skills: string
  ): string | null => {
    const skillList = skills
      .split(",")
      .map((skill) => skill.trim())
      .filter((skill) => skill.length > 0);

    if (skillList.length === 0) {
      return "Please enter the required skills.";
    }

    if (skillList.length > 30) {
      return "You can enter a maximum of 30 skills.";
    }

    const seenSkills = new Set<string>();

    for (const skill of skillList) {
      if (skill.length < 2) {
        return `Invalid skill "${skill}". Each skill must contain at least 2 characters.`;
      }

      if (skill.length > 100) {
        return `Skill "${skill}" cannot exceed 100 characters.`;
      }

      // Allow letters, numbers and common skill characters:
      // + # . - / &
      if (!/^[A-Za-z0-9][A-Za-z0-9\s+#./&-]*$/.test(skill)) {
        return `Invalid skill "${skill}". Please enter a valid skill name.`;
      }

      // A skill must contain at least one letter.
      if (!/[A-Za-z]/.test(skill)) {
        return `Invalid skill "${skill}". A skill must contain letters.`;
      }

      const normalizedSkill = skill.toLowerCase();

      if (seenSkills.has(normalizedSkill)) {
        return `Duplicate skill "${skill}" entered.`;
      }

      seenSkills.add(normalizedSkill);
    }

    return null;
  };

  // =====================================================
  // EXPERIENCE VALIDATION
  // =====================================================

  const validateExperience = (
    experience: string
  ): string | null => {
    const value = experience
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");

    if (!value) {
      return "Please enter the required experience.";
    }

    if (value.length > 100) {
      return "Experience requirement cannot exceed 100 characters.";
    }

    // Fresher
    if (
      value === "fresher" ||
      value === "freshers" ||
      value === "entry level" ||
      value === "entry-level"
    ) {
      return null;
    }

    // Examples accepted:
    // 1
    // 1 year
    // 1 years
    // 6 years
    // 10 years
    //
    // Maximum realistic single experience = 50 years.
    const singleExperienceMatch = value.match(
      /^(\d+(?:\.\d+)?)\s*(?:years?|yrs?)?$/
    );

    if (singleExperienceMatch) {
      const years = Number(singleExperienceMatch[1]);

      if (!Number.isFinite(years)) {
        return "Please enter a valid experience requirement.";
      }

      if (years < 0 || years > 50) {
        return "Please enter a realistic experience value between 0 and 50 years.";
      }

      return null;
    }

    // Examples accepted:
    // 1-2
    // 1-2 years
    // 2 - 5 years
    // 0-2 years
    const rangeMatch = value.match(
      /^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)\s*(?:years?|yrs?)?$/
    );

    if (rangeMatch) {
      const minimumYears = Number(rangeMatch[1]);
      const maximumYears = Number(rangeMatch[2]);

      if (
        !Number.isFinite(minimumYears) ||
        !Number.isFinite(maximumYears)
      ) {
        return "Please enter a valid experience range.";
      }

      if (
        minimumYears < 0 ||
        maximumYears < 0 ||
        minimumYears > 50 ||
        maximumYears > 50
      ) {
        return "Please enter a realistic experience range between 0 and 50 years.";
      }

      if (minimumYears > maximumYears) {
        return "Minimum experience cannot be greater than maximum experience.";
      }

      return null;
    }

    // Examples accepted:
    // 5+
    // 5+ years
    // 10+ years
    const plusMatch = value.match(
      /^(\d+(?:\.\d+)?)\s*\+\s*(?:years?|yrs?)?$/
    );

    if (plusMatch) {
      const minimumYears = Number(plusMatch[1]);

      if (
        !Number.isFinite(minimumYears) ||
        minimumYears < 0 ||
        minimumYears > 50
      ) {
        return "Please enter a realistic experience value.";
      }

      return null;
    }

    return (
      "Invalid experience. Examples: Fresher, 1-2, 6 years, 10 years, 5+ years."
    );
  };

  // =====================================================
  // LOCATION VALIDATION
  // =====================================================

  const validateLocation = (
    value: string
  ): string | null => {
    const normalizedLocation = value
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");

    if (!normalizedLocation) {
      return "Please enter the job location.";
    }

    if (normalizedLocation.length < 2) {
      return "Location must contain at least 2 characters.";
    }

    if (normalizedLocation.length > 150) {
      return "Location cannot exceed 150 characters.";
    }

    // Location must contain letters and spaces only.
    if (!lettersAndSpacesOnly.test(normalizedLocation)) {
      return "Location can contain letters and spaces only.";
    }

    if (!validLocations.has(normalizedLocation)) {
      return "Please enter a recognized location.";
    }

    return null;
  };

  // =====================================================
  // LOGOUT
  // =====================================================

  const handleLogout = async (): Promise<void> => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      toast.error("Unable to logout.");
      return;
    }

    toast.success("Signed out successfully.");

    navigate("/hr/login", {
      replace: true,
    });
  };

  // =====================================================
  // CREATE JOB
  // =====================================================

  const handleCreateJob = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();

    // =================================================
    // CLEAN INPUTS
    // =================================================

    const trimmedJobTitle = jobTitle.trim();
    const trimmedDepartment = department.trim();
    const trimmedSkills = skillsRequired.trim();
    const trimmedExperience = experienceRequired.trim();
    const trimmedLocation = location.trim();

    // =================================================
    // JOB TITLE VALIDATION
    // =================================================

    if (!trimmedJobTitle) {
      toast.error("Please enter the job title.");
      return;
    }

    if (trimmedJobTitle.length < 2) {
      toast.error(
        "Job title must contain at least 2 characters."
      );
      return;
    }

    if (trimmedJobTitle.length > 100) {
      toast.error(
        "Job title cannot exceed 100 characters."
      );
      return;
    }

    if (!lettersAndSpacesOnly.test(trimmedJobTitle)) {
      toast.error(
        "Job title can contain letters and spaces only."
      );
      return;
    }

    // =================================================
    // DEPARTMENT VALIDATION
    // =================================================

    if (!trimmedDepartment) {
      toast.error("Please enter the department.");
      return;
    }

    if (trimmedDepartment.length < 2) {
      toast.error(
        "Department must contain at least 2 characters."
      );
      return;
    }

    if (trimmedDepartment.length > 100) {
      toast.error(
        "Department cannot exceed 100 characters."
      );
      return;
    }

    if (!lettersAndSpacesOnly.test(trimmedDepartment)) {
      toast.error(
        "Department can contain letters and spaces only."
      );
      return;
    }

    // =================================================
    // SKILLS VALIDATION
    // =================================================

    const skillsError = validateSkills(trimmedSkills);

    if (skillsError) {
      toast.error(skillsError);
      return;
    }

    // =================================================
    // EXPERIENCE VALIDATION
    // =================================================

    const experienceError =
      validateExperience(trimmedExperience);

    if (experienceError) {
      toast.error(experienceError);
      return;
    }

    // =================================================
    // LOCATION VALIDATION
    // =================================================

    const locationError =
      validateLocation(trimmedLocation);

    if (locationError) {
      toast.error(locationError);
      return;
    }

    // =================================================
    // CLOSING DATE VALIDATION
    // =================================================

    if (!closingDate) {
      toast.error("Please select the closing date.");
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const selectedClosingDate = new Date(
      `${closingDate}T00:00:00`
    );

    if (
      Number.isNaN(
        selectedClosingDate.getTime()
      )
    ) {
      toast.error("Please select a valid closing date.");
      return;
    }

    if (selectedClosingDate < today) {
      toast.error(
        "Closing date cannot be in the past."
      );
      return;
    }

    // =================================================
    // START LOADING
    // =================================================

    setLoading(true);

    try {
      // =================================================
      // GET LOGGED-IN USER
      // =================================================

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast.error("Please login again.");

        navigate("/hr/login", {
          replace: true,
        });

        return;
      }

      // =================================================
      // FIND HR ADMIN
      // =================================================

      const { data: admin, error: adminError } =
        await supabase
          .from("hr_admin")
          .select("admin_id")
          .eq("email", user.email ?? "")
          .maybeSingle();

      if (adminError) {
        console.error(
          "HR admin error:",
          adminError
        );

        toast.error(
          "Unable to find HR admin."
        );

        return;
      }

      if (!admin) {
        toast.error(
          "HR admin profile not found."
        );

        return;
      }

      // =================================================
      // VALIDATE ADMIN ID
      // =================================================

      const adminId = Number(admin.admin_id);

      if (
        !Number.isInteger(adminId) ||
        adminId <= 0
      ) {
        toast.error(
          "Invalid HR admin information."
        );

        return;
      }

      // =================================================
      // INSERT JOB
      // =================================================

      const { data, error } = await supabase
        .from("job_posting")
        .insert({
          admin_id: adminId,
          job_title: trimmedJobTitle,
          department: trimmedDepartment,
          skills_required: trimmedSkills,
          experience_required: trimmedExperience,
          location: trimmedLocation,
          status: "active",
          posted_date: new Date()
            .toISOString()
            .split("T")[0],
          closing_date: closingDate,
        })
        .select()
        .single();

      if (error) {
        console.error(
          "Create job error:",
          error
        );

        toast.error(
          error.message ||
            "Unable to create job."
        );

        return;
      }

      console.log(
        "Created job:",
        data
      );

      toast.success(
        "Job posted successfully!"
      );

      // =================================================
      // GO TO JOB LIST
      // =================================================

      navigate("/hr/jobs", {
        replace: true,
      });
    } catch (error: unknown) {
      console.error(
        "Create job error:",
        error
      );

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to create job."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // BACK
  // =====================================================

  const goBack = (): void => {
    navigate("/hr/jobs");
  };

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100">

      {/* =================================================
          HEADER
      ================================================= */}

      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0b1120]/95 backdrop-blur-xl">

        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">

          {/* LOGO */}

          <button
            type="button"
            onClick={() =>
              navigate("/hr/dashboard")
            }
            className="flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/30">

              <Sparkles
                size={20}
                className="text-white"
              />

            </div>

            <div className="text-left">

              <div className="text-xl font-bold tracking-tight text-white">

                Intell
                <span className="text-blue-500">
                  Hire
                </span>

              </div>

              <div className="text-[10px] uppercase tracking-widest text-slate-500">
                HR Portal
              </div>

            </div>
          </button>

          {/* LOGOUT */}

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30 border border-slate-700 text-sm transition"
          >
            <LogOut size={16} />

            <span className="hidden sm:inline">
              Logout
            </span>
          </button>

        </div>

      </header>

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="max-w-4xl mx-auto px-6 py-8">

        {/* BACK */}

        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition mb-6"
        >
          <ArrowLeft size={16} />

          Back to Jobs
        </button>

        {/* PAGE HEADER */}

        <div className="mb-8">

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium mb-4">

            <Briefcase size={13} />

            Job Management

          </div>

          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
            Create New Job
          </h1>

          <p className="text-slate-400 mt-2">
            Create and publish a new job opening.
          </p>

        </div>

        {/* =================================================
            FORM
        ================================================= */}

        <form
          onSubmit={handleCreateJob}
          className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 md:p-8"
        >

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* JOB TITLE */}

            <div className="md:col-span-2">

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Job Title
              </label>

              <input
                type="text"
                value={jobTitle}
                onChange={(event) =>
                  setJobTitle(
                    event.target.value
                  )
                }
                placeholder="e.g. Frontend Developer"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 outline-none focus:border-blue-500/50 transition"
              />

            </div>

            {/* DEPARTMENT */}

            <div>

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Department
              </label>

              <input
                type="text"
                value={department}
                onChange={(event) =>
                  setDepartment(
                    event.target.value
                  )
                }
                placeholder="e.g. Engineering"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 outline-none focus:border-blue-500/50 transition"
              />

            </div>

            {/* LOCATION */}

            <div>

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Location
              </label>

              <input
                type="text"
                value={location}
                onChange={(event) =>
                  setLocation(
                    event.target.value
                  )
                }
                placeholder="e.g. Bengaluru / Remote"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 outline-none focus:border-blue-500/50 transition"
              />

            </div>

            {/* EXPERIENCE */}

            <div>

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Experience Required
              </label>

              <input
                type="text"
                value={experienceRequired}
                onChange={(event) =>
                  setExperienceRequired(
                    event.target.value
                  )
                }
                placeholder="e.g. 0-2 years"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 outline-none focus:border-blue-500/50 transition"
              />

            </div>

            {/* CLOSING DATE */}

            <div>

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Closing Date
              </label>

              <input
                type="date"
                value={closingDate}
                onChange={(event) =>
                  setClosingDate(
                    event.target.value
                  )
                }
                min={
                  new Date()
                    .toISOString()
                    .split("T")[0]
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white outline-none focus:border-blue-500/50 transition"
              />

            </div>

            {/* SKILLS */}

            <div className="md:col-span-2">

              <label className="block text-sm font-medium text-slate-300 mb-2">
                Required Skills
              </label>

              <textarea
                value={skillsRequired}
                onChange={(event) =>
                  setSkillsRequired(
                    event.target.value
                  )
                }
                placeholder="e.g. React, TypeScript, JavaScript, HTML, CSS"
                rows={5}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder:text-slate-600 outline-none focus:border-blue-500/50 transition resize-none"
              />

              <p className="text-xs text-slate-500 mt-2">
                Separate multiple skills using commas.
              </p>

            </div>

          </div>

          {/* =================================================
              ACTIONS
          ================================================= */}

          <div className="flex flex-col sm:flex-row justify-end gap-3 mt-8 pt-6 border-t border-slate-800">

            <button
              type="button"
              onClick={goBack}
              disabled={loading}
              className="px-5 py-3 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-sm font-medium transition disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition disabled:opacity-50 shadow-lg shadow-blue-600/10"
            >

              <Save size={17} />

              {loading
                ? "Publishing..."
                : "Publish Job"}

            </button>

          </div>

        </form>

      </main>

    </div>
  );
}