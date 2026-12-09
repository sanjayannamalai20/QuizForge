document.addEventListener('DOMContentLoaded', async () => {
  const quizSelect = document.getElementById('inv-select-quiz');
  const infoBox = document.getElementById('quiz-info-box');
  const infoTitle = document.getElementById('info-quiz-title');
  const infoDesc = document.getElementById('info-quiz-desc');
  const infoDuration = document.getElementById('info-quiz-duration');
  const infoMarks = document.getElementById('info-quiz-marks');
  const checklist = document.getElementById('students-checklist');
  const btnSend = document.getElementById('btn-send-invitations');
  const btnSelectAll = document.getElementById('btn-select-all');
  const btnDeselectAll = document.getElementById('btn-deselect-all');

  let publishedQuizzes = [];

  // Logout
  document.getElementById('btn-logout').addEventListener('click', async () => {
    await api.post('/auth/logout');
    window.location.href = '/admin/login.html';
  });

  // Load published quizzes
  try {
    const res = await api.get('/quizzes?status=published');
    if (res.success && res.data.quizzes) {
      publishedQuizzes = res.data.quizzes;
      quizSelect.innerHTML =
        '<option value="">-- Select Published Quiz --</option>' +
        publishedQuizzes
          .map((q) => `<option value="${q._id}">${escapeHTML(q.title)}</option>`)
          .join('');
    }
  } catch (err) {
    showToast('Failed to load published quizzes', 'error');
  }

  // Quiz change handler
  quizSelect.addEventListener('change', async (e) => {
    const quizId = e.target.value;
    if (!quizId) {
      infoBox.classList.add('d-none');
      checklist.innerHTML = '<div class="text-center py-4 text-muted">Please select a published quiz.</div>';
      btnSend.disabled = true;
      return;
    }

    const quiz = publishedQuizzes.find((q) => q._id === quizId);
    if (quiz) {
      infoTitle.textContent = quiz.title;
      infoDesc.textContent = quiz.description || 'No instructions provided.';
      infoDuration.textContent = quiz.duration;
      infoMarks.textContent = quiz.totalMarks;
      infoBox.classList.remove('d-none');
    }

    // Load active students
    checklist.innerHTML = '<div class="text-center py-4 text-muted">Loading student list...</div>';
    try {
      const res = await api.get('/students?status=active');
      if (res.success && res.data.students) {
        const students = res.data.students;
        if (students.length === 0) {
          checklist.innerHTML = '<div class="text-center py-4 text-muted">No active students registered.</div>';
          btnSend.disabled = true;
          return;
        }

        const assignedSet = new Set(
          (quiz.assignedStudents || []).map((s) => (s._id ? s._id.toString() : s.toString()))
        );

        checklist.innerHTML = students
          .map(
            (s) => `
          <label class="list-group-item d-flex align-items-center gap-3">
            <input class="form-check-input flex-shrink-0 student-inv-cb" type="checkbox" value="${s._id}" ${
              assignedSet.has(s._id.toString()) ? 'checked' : ''
            }>
            <div>
              <div class="fw-semibold">${escapeHTML(s.name)}</div>
              <div class="small text-muted">${escapeHTML(s.email)}</div>
            </div>
          </label>
        `
          )
          .join('');

        btnSend.disabled = false;
      }
    } catch (err) {
      checklist.innerHTML = `<div class="text-center py-4 text-danger">${escapeHTML(err.message)}</div>`;
    }
  });

  btnSelectAll.addEventListener('click', () => {
    document.querySelectorAll('.student-inv-cb').forEach((cb) => (cb.checked = true));
  });

  btnDeselectAll.addEventListener('click', () => {
    document.querySelectorAll('.student-inv-cb').forEach((cb) => (cb.checked = false));
  });

  // Submit invitations
  btnSend.addEventListener('click', async () => {
    const quizId = quizSelect.value;
    const selectedStudents = Array.from(document.querySelectorAll('.student-inv-cb:checked')).map((cb) => cb.value);

    if (!quizId) {
      showToast('Please select a quiz.', 'warning');
      return;
    }

    if (selectedStudents.length === 0) {
      showToast('Please select at least one recipient student.', 'warning');
      return;
    }

    try {
      btnSend.disabled = true;
      btnSend.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Sending Emails...';

      const res = await api.post('/invitations/send', {
        quizId,
        studentIds: selectedStudents,
      });

      if (res.success) {
        showToast(res.message);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btnSend.disabled = false;
      btnSend.innerHTML = '✉️ Send Email Invitations';
    }
  });
});
