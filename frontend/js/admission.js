/**
 * admission.js — Client Validation & API Submissions for College Forms
 *
 * Handles:
 *   1. College Admission Enquiry Form (#admissionForm -> POST /api/admissions)
 *   2. Contact Us Form (#contactForm -> POST /api/contact)
 *   3. Alumni Association Registration Form (#alumniForm -> POST /api/alumni)
 *   4. Stakeholder Feedback Form (#feedbackForm -> POST /api/feedback)
 *   5. Confidential Grievance Redressal Form (#grievanceForm -> POST /api/grievances, multipart)
 */

document.addEventListener('DOMContentLoaded', () => {
    const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim().toLowerCase());
    const validatePhone = (phone) => /^(\+91[\-\s]?)?[6-9]\d{9}$/.test(String(phone || '').replace(/[\s\-()]/g, ''));

    function validateForm(form) {
        let isValid = true;
        form.querySelectorAll('[required]').forEach((input) => {
            input.style.borderColor = '';
            const isCheck = input.type === 'checkbox';
            const empty = isCheck ? !input.checked : !String(input.value || '').trim();
            if (empty) {
                isValid = false;
                input.style.borderColor = '#EF4444';
            } else if (input.type === 'email' && !validateEmail(input.value)) {
                isValid = false;
                input.style.borderColor = '#EF4444';
            } else if (input.type === 'tel' && input.value.trim() && !validatePhone(input.value)) {
                isValid = false;
                input.style.borderColor = '#EF4444';
            }
        });
        return isValid;
    }

    document.querySelectorAll('form input, form select, form textarea').forEach((input) => {
        input.addEventListener('input', () => { input.style.borderColor = ''; });
        input.addEventListener('change', () => { input.style.borderColor = ''; });
    });

    // 1. College Admission Enquiry Form
    const admissionForm = document.getElementById('admissionForm');
    if (admissionForm) {
        admissionForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!validateForm(admissionForm)) {
                window.showFormMessage(admissionForm, 'Please fill in all required fields with a valid email and 10-digit mobile number.', 'error');
                return;
            }
            try {
                await CollegeAPI.submitForm(admissionForm, '/admissions', {
                    successMessage: 'Thank you! Your college admission enquiry has been recorded. Our Admission Cell will reach out shortly.',
                });
            } catch (err) {
                console.error('[AdmissionForm]', err);
            }
        });
    }

    // 2. Contact Us Form
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!validateForm(contactForm)) {
                window.showFormMessage(contactForm, 'Please complete all required contact fields properly.', 'error');
                return;
            }
            try {
                await CollegeAPI.submitForm(contactForm, '/contact', {
                    successMessage: 'Your message has been submitted successfully. Our office will respond shortly.',
                });
            } catch (err) {
                console.error('[ContactForm]', err);
            }
        });
    }

    // 3. Alumni Registration Form
    const alumniForm = document.getElementById('alumniForm');
    if (alumniForm) {
        alumniForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!validateForm(alumniForm)) {
                window.showFormMessage(alumniForm, 'Please complete all required alumni registration fields and accept consent.', 'error');
                return;
            }
            try {
                await CollegeAPI.submitForm(alumniForm, '/alumni', {
                    successMessage: 'Thank you for registering with the Alumni Association! Your record has been securely stored.',
                });
            } catch (err) {
                console.error('[AlumniForm]', err);
            }
        });
    }

    // 4. Stakeholder Feedback Form (Students / Faculty / Alumni / Employers)
    const feedbackForm = document.getElementById('feedbackForm');
    const feedbackQuestionsBox = document.getElementById('feedbackRatingQuestions');
    const stakeholderSelect = document.getElementById('fbStakeholderType');

    const FEEDBACK_QUESTION_SETS = {
        student: [
            { key: 'curriculumRelevance', label: 'Depth and relevance of curriculum to employability and higher studies' },
            { key: 'teachingQuality', label: 'Effectiveness of faculty teaching, ICT tools & mentoring support' },
            { key: 'labLibraryResources', label: 'Availability of Library, Laboratories & Computing infrastructure' },
            { key: 'evaluationFairness', label: 'Transparency and timeliness of Continuous Internal Evaluation (CIE)' },
        ],
        faculty: [
            { key: 'syllabusFlexibility', label: 'Academic flexibility & scope for curriculum enrichment / add-on modules' },
            { key: 'ictSupport', label: 'ICT classroom, LMS, and Library research database support' },
            { key: 'researchSupport', label: 'Institutional encouragement for faculty research, FDPs & seminars' },
            { key: 'governanceAtmosphere', label: 'Participative governance and transparent academic administration' },
        ],
        alumni: [
            { key: 'industryPreparedness', label: 'Contribution of degree curriculum to current workplace readiness' },
            { key: 'communicationEthics', label: 'Development of communication skills, teamwork & ethical values' },
            { key: 'placementGuidance', label: 'Effectiveness of Training, Placement & higher education mentoring' },
            { key: 'institutionalPride', label: 'Overall satisfaction with alma mater quality and engagement' },
        ],
        employer: [
            { key: 'technicalSkill', label: 'Domain knowledge & problem-solving capability of graduates' },
            { key: 'communicationSkills', label: 'Written, verbal communication & collaborative teamwork' },
            { key: 'adaptability', label: 'Openness to learning new tools and workplace adaptability' },
            { key: 'workplaceEthics', label: 'Professional integrity, accountability & work ethics' },
        ],
    };

    function renderFeedbackQuestions(type = 'student') {
        if (!feedbackQuestionsBox) return;
        const questions = FEEDBACK_QUESTION_SETS[type] || FEEDBACK_QUESTION_SETS.student;
        feedbackQuestionsBox.innerHTML = questions.map((q) => `
            <div class="feedback-question-row">
                <span class="fq-label">${escapeHtml(q.label)}</span>
                <select name="rating_${escapeHtml(q.key)}" class="form-control fq-select" required>
                    <option value="">Select Rating</option>
                    <option value="5">5 — Excellent</option>
                    <option value="4">4 — Very Good</option>
                    <option value="3">3 — Good</option>
                    <option value="2">2 — Fair</option>
                    <option value="1">1 — Needs Improvement</option>
                </select>
            </div>
        `).join('');

        const orgRow = document.getElementById('fbOrganizationGroup');
        if (orgRow) {
            orgRow.style.display = (type === 'employer' || type === 'alumni') ? 'block' : 'none';
        }
    }

    if (feedbackForm && feedbackQuestionsBox) {
        renderFeedbackQuestions(stakeholderSelect?.value || 'student');
        stakeholderSelect?.addEventListener('change', (e) => {
            renderFeedbackQuestions(e.target.value);
        });

        feedbackForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!validateForm(feedbackForm)) {
                window.showFormMessage(feedbackForm, 'Please answer all rating parameters and confirm consent.', 'error');
                return;
            }
            try {
                await CollegeAPI.submitForm(feedbackForm, '/feedback', {
                    buildPayload: (form, fd) => {
                        const ratings = {};
                        for (const [k, v] of fd.entries()) {
                            if (k.startsWith('rating_')) {
                                ratings[k.replace('rating_', '')] = Number(v);
                            }
                        }
                        return {
                            stakeholderType: fd.get('stakeholderType'),
                            academicYear: fd.get('academicYear'),
                            departmentId: fd.get('departmentId') ? Number(fd.get('departmentId')) : null,
                            programmeName: fd.get('programmeName') || '',
                            respondentName: fd.get('respondentName') || '',
                            respondentEmail: fd.get('respondentEmail') || '',
                            organizationName: fd.get('organizationName') || '',
                            suggestions: fd.get('suggestions') || '',
                            ratings,
                            consentAccepted: form.querySelector('[name="consentAccepted"]')?.checked === true,
                        };
                    },
                    successMessage: 'Thank you! Your confidential stakeholder feedback has been submitted for IQAC analysis.',
                    onSuccess: () => renderFeedbackQuestions(stakeholderSelect?.value || 'student'),
                });
            } catch (err) {
                console.error('[FeedbackForm]', err);
            }
        });
    }

    // 5. Confidential Grievance Form
    const grievanceForm = document.getElementById('grievanceForm');
    if (grievanceForm) {
        const anonCheckbox = document.getElementById('grvAnonymous');
        const identFields = document.getElementById('grvIdentityFields');
        anonCheckbox?.addEventListener('change', () => {
            if (identFields) identFields.style.opacity = anonCheckbox.checked ? '0.6' : '1';
        });

        grievanceForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (!validateForm(grievanceForm)) {
                window.showFormMessage(grievanceForm, 'Please select a grievance category, describe your issue (min. 15 chars), and confirm consent.', 'error');
                return;
            }
            try {
                await CollegeAPI.submitForm(grievanceForm, '/grievances', {
                    multipart: true,
                    buildFormData: (form) => {
                        const fd = new FormData(form);
                        fd.set('isAnonymous', form.querySelector('[name="isAnonymous"]')?.checked ? 'true' : 'false');
                        fd.set('consentAccepted', form.querySelector('[name="consentAccepted"]')?.checked ? 'true' : 'false');
                        return fd;
                    },
                    successMessage: (res) => {
                        const ref = res?.data?.referenceNumber || 'Recorded';
                        return `Confidential grievance submitted safely. Tracking Reference: ${ref}. Only authorized Grievance Committee officers can view this record.`;
                    },
                });
            } catch (err) {
                console.error('[GrievanceForm]', err);
            }
        });
    }
});
