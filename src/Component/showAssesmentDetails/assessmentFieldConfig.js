export const assessmentFieldConfig = {
  "Treatment Plan": [
    {
      label: "Exercises / Modalities / Frequency / Duration",
      key: "exercises",
    },
    { label: "Progression Strategy", key: "progressionStrategy" },
  ],

  Neurological: [
    // 1. Patient & Referral
    { section: "1. Patient & Referral" },
    { label: "Patient Name", key: "patientName" },
    { label: "Age", key: "age" },
    { label: "Gender", key: "gender" },
    { label: "Occupation", key: "occupation" },
    { label: "Address", key: "address" },
    { label: "Contact Number", key: "contactNumber" },
    { label: "Emergency Contact", key: "emergencyContact" },
    { label: "Referred By", key: "referredBy" },
    { label: "Medical Diagnosis", key: "medicalDiagnosis" },
    { label: "Affected Side", key: "affectedSide" },
    { label: "Date of Evaluation", key: "dateOfEvaluation", type: "date" },
    { label: "Physiotherapist Name", key: "physiotherapistName" },

    // 2. Presenting Problem & History
    { section: "2. Presenting Problem & History" },
    { label: "Chief Complaint", key: "chiefComplaint" },
    { label: "Onset", key: "onset" },
    { label: "Duration of Condition", key: "durationOfCondition" },
    { label: "History of Present Illness", key: "historyOfPresentIllness" },
    { label: "Aggravating Factors", key: "aggravatingFactors" },
    { label: "Functional Limitations", key: "functionalLimitations" },
    { label: "Past Medical History", key: "pastMedicalHistory" },
    { label: "Surgical History", key: "surgicalHistory" },
    { label: "Current Medication", key: "currentMedication" },
    { label: "Family History", key: "familyHistory" },
    { label: "MRI Reports", key: "mriReports" },
    { label: "Precautions", key: "precautions" },

    // 3. Initial Observation
    { section: "3. Initial Observation" },
    { label: "Build & Nutrition", key: "buildNutrition" },
    { label: "Posture", key: "posture" },
    { label: "Scars", key: "scars" },
    { label: "Pain Site", key: "painSite" },
    { label: "Pain Type", key: "painType" },
    { label: "VAS Score", key: "vasScore" },
    { label: "Communication", key: "communication" },
    { label: "Patient Goals", key: "patientGoals" },

    // 4. Motor Examination
    { section: "4. Motor Examination" },
    {
      label: "Manual Muscle Testing (MMT)",
      key: "mmtRows",
      type: "table",
      columns: [
        { label: "Muscle", key: "muscle" },
        { label: "Right", key: "right" },
        { label: "Left", key: "left" },
        { label: "Notes", key: "notes" },
      ],
    },
    {
      label: "Modified Ashworth Scale (MAS)",
      key: "masRows",
      type: "table",
      columns: [
        { label: "Muscle", key: "muscle" },
        { label: "Right", key: "right" },
        { label: "Left", key: "left" },
        { label: "Notes", key: "notes" },
      ],
    },

    // 5. Sensory, Reflex & Coordination
    { section: "5. Sensory, Reflex & Coordination" },
    {
      label: "Sensory Examination",
      key: "sensoryRows",
      type: "table",
      columns: [
        { label: "Test", key: "test" },
        { label: "Right", key: "right" },
        { label: "Left", key: "left" },
        { label: "Findings", key: "findings" },
      ],
    },
    { label: "Superficial Reflexes", key: "superficialReflexes" },
    { label: "Deep Reflexes", key: "deepReflexes" },
    { label: "Pathological Reflexes", key: "pathologicalReflexes" },
    { label: "Clonus", key: "clonus" },
    { label: "Coordination", key: "coordination" },

    // 6. Cranial Nerve & Cognition
    { section: "6. Cranial Nerve & Cognition" },
    { label: "Cranial Nerve Examination", key: "cranialNerveExamination" },
    { label: "Orientation", key: "orientation" },
    { label: "Memory", key: "memory" },
    { label: "Speech", key: "speech" },
    { label: "Perception", key: "perception" },
    { label: "Mood", key: "mood" },

    // 7. Balance & Mobility
    { section: "7. Balance & Mobility" },
    {
      label: "Mobility Assessment",
      key: "mobilityRows",
      type: "table",
      columns: [
        { label: "Task", key: "task" },
        { label: "Performance", key: "performance" },
        { label: "Assistance", key: "assistance" },
        { label: "Notes", key: "notes" },
      ],
    },
    { label: "Bed Mobility", key: "bedMobility" },
    { label: "Gait Pattern", key: "gaitPattern" },
    { label: "Balance", key: "balance" },
    { label: "Assistive Devices", key: "assistiveDevices" },

    // 8. Function & Participation
    { section: "8. Function & Participation" },
    {
      label: "Functional Assessment",
      key: "functionRows",
      type: "table",
      columns: [
        { label: "Activity", key: "activity" },
        { label: "Ability", key: "ability" },
        { label: "Assistance", key: "assistance" },
        { label: "Notes", key: "notes" },
      ],
    },
    { label: "ADLs", key: "adls" },
    { label: "Family Support", key: "familySupport" },

    // 9. Outcome Measures
    { section: "9. Outcome Measures" },
    {
      label: "Outcome Measures",
      key: "outcomeRows",
      type: "table",
      columns: [
        { label: "Measure", key: "measure" },
        { label: "Baseline", key: "baseline" },
        { label: "Reassessment", key: "reassessment" },
        { label: "Notes", key: "notes" },
      ],
    },
    { label: "FIM Scores", key: "fimScores" },

    // 10. Impression & Problem List
    { section: "10. Impression & Problem List" },
    { label: "Clinical Summary", key: "clinicalSummary" },
    { label: "Key Impairments", key: "keyImpairments" },
    { label: "Activity Limitations", key: "activityLimitations" },
    { label: "Participation Restrictions", key: "participationRestrictions" },
    { label: "Prognostic Factors", key: "prognosticFactors" },
    { label: "Caregiver Priorities", key: "caregiverPriorities" },
    { label: "Problem List", key: "problemList" },

    // 11. Goals & Plan
    { section: "11. Goals & Plan" },
    {
      label: "Goals",
      key: "goalRows",
      type: "table",
      columns: [
        { label: "Priority", key: "priority" },
        { label: "Problem", key: "problem" },
        { label: "Baseline", key: "baseline" },
        { label: "Target", key: "target" },
        { label: "Target Date", key: "targetDate", type: "date" },
      ],
    },
    { label: "Short Term Goals", key: "shortTermGoals" },
    { label: "Long Term Goals", key: "longTermGoals" },
    { label: "Planned Interventions", key: "plannedInterventions" },
    { label: "Frequency / Review", key: "frequencyReview" },
    { label: "Home Programme", key: "homeProgramme" },
    { label: "Further Referral", key: "referralFurther" },
    { label: "Follow Up", key: "followUp" },

    // 12. Progress Notes
    { section: "12. Progress Notes" },
    {
      label: "Progress Notes",
      key: "progressRows",
      type: "table",
      columns: [
        { label: "Date", key: "date", type: "date" },
        { label: "Subjective", key: "subjective" },
        { label: "Objective", key: "objective" },
        { label: "Plan", key: "plan" },
      ],
    },

    // 13. Reassessment Summary
    { section: "13. Reassessment Summary" },
    { label: "Change from Baseline", key: "changeFromBaseline" },
    { label: "Goals Status", key: "goalsStatus" },
    { label: "Updated Problem List", key: "updatedProblemList" },
    { label: "Plan Modification", key: "planModification" },

    // 14. Consent
    { section: "14. Consent" },
    { label: "Consent Name", key: "consentName" },
    { label: "Consent Relationship", key: "consentRelationship" },
    { label: "Patient Consent", key: "patientConsent" },
    { label: "Patient Signature", key: "patientSignature" },
    { label: "Patient Date", key: "datePatient", type: "date" },

    // 15. Clinician Authentication
    { section: "15. Clinician Authentication" },
    { label: "Physiotherapist Name", key: "physiotherapistName" },
    { label: "Qualification", key: "qualification" },
    { label: "Physiotherapist Signature", key: "physiotherapistSignature" },
    { label: "Physiotherapist Date", key: "datePhysiotherapist", type: "date" },
  ],
};
