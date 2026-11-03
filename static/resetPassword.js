const noticeBackdrop = document.getElementById('noticeBackdrop');
const noticeTitle = document.getElementById('noticeTitle');
const noticeMessage = document.getElementById('noticeMessage');
const noticeIcon = document.getElementById('noticeIcon');
const noticeDialog = document.querySelector('.notice-dialog');
const closeNoticeBtn = document.getElementById('closeNotice');

function showNotice(message, type = 'info') {
  if (!noticeBackdrop || !noticeTitle || !noticeMessage || !noticeDialog) return;

  noticeMessage.textContent = message;
  noticeTitle.textContent = type === 'success' ? 'Success' : type === 'error' ? 'Error' : 'Notice';
  noticeIcon.textContent = type === 'success' ? 'check_circle' : type === 'error' ? 'error' : 'info';

  noticeDialog.classList.remove('success', 'error');
  if (type === 'success') noticeDialog.classList.add('success');
  if (type === 'error') noticeDialog.classList.add('error');

  noticeBackdrop.classList.remove('hidden');
  noticeBackdrop.setAttribute('aria-hidden', 'false');
}

function hideNotice() {
  if (!noticeBackdrop) return;
  noticeBackdrop.classList.add('hidden');
  noticeBackdrop.setAttribute('aria-hidden', 'true');
}

closeNoticeBtn?.addEventListener('click', hideNotice);
noticeBackdrop?.addEventListener('click', (event) => {
  if (event.target === noticeBackdrop) hideNotice();
});

document.getElementById('resetForm')?.addEventListener('submit', async function (event) {
  event.preventDefault();

  const phoneNumber = document.getElementById('phoneNumber')?.value.trim();
  const responseMessage = document.getElementById('responseMessage');

  if (!phoneNumber) {
    responseMessage.textContent = 'Please enter your phone number.';
    responseMessage.style.color = '#ef4444';
    showNotice('Please enter your phone number before continuing.', 'error');
    return;
  }

  responseMessage.textContent = 'Processing...';
  responseMessage.style.color = '#4f46e5';

  try {
    const response = await fetch('http://127.0.0.1:5000/resetPassword', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber })
    });

    const result = await response.json();
    const message = result.log || 'Password reset request submitted successfully.';
    const isSuccess = Boolean(result.status);

    responseMessage.textContent = message;
    responseMessage.style.color = isSuccess ? '#16a34a' : '#ef4444';
    showNotice(message, isSuccess ? 'success' : 'error');
  } catch (error) {
    responseMessage.textContent = 'Error processing request.';
    responseMessage.style.color = '#ef4444';
    showNotice('Unable to process the password reset request right now. Please try again.', 'error');
  }
});
