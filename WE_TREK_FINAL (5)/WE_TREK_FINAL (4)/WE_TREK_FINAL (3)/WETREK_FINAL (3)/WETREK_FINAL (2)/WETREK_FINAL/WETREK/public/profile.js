// profile.js - Handles profile page interactions

// Profile Picture Upload
const profilePictureInput = document.getElementById('profilePictureInput');
if (profilePictureInput) {
    profilePictureInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('profilePicture', file);

        try {
            const response = await fetch('/profile/upload-picture', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                showToast(data.message, 'success');
                // Reload page to show new picture
                setTimeout(() => location.reload(), 1000);
            } else {
                showToast(data.message || 'Upload failed', 'error');
            }
        } catch (error) {
            console.error('Upload error:', error);
            showToast('Upload failed', 'error');
        }
    });
}

// Delete Profile Picture
const deleteProfilePicture = document.getElementById('deleteProfilePicture');
if (deleteProfilePicture) {
    deleteProfilePicture.addEventListener('click', async () => {
        if (!confirm('Are you sure you want to delete your profile picture?')) {
            return;
        }

        try {
            const response = await fetch('/profile/delete-picture', {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                showToast(data.message, 'success');
                setTimeout(() => location.reload(), 1000);
            } else {
                showToast(data.message || 'Delete failed', 'error');
            }
        } catch (error) {
            console.error('Delete error:', error);
            showToast('Delete failed', 'error');
        }
    });
}

// Password Change - Send OTP
const sendPasswordOtp = document.getElementById('sendPasswordOtp');
if (sendPasswordOtp) {
    sendPasswordOtp.addEventListener('click', async () => {
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        if (!newPassword || !confirmPassword) {
            showToast('Please fill in all password fields', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            showToast('New passwords do not match', 'error');
            return;
        }

        if (newPassword.length < 6) {
            showToast('Password must be at least 6 characters', 'error');
            return;
        }

        // Show loading state
        const originalText = sendPasswordOtp.innerText;
        sendPasswordOtp.innerText = 'Sending OTP...';
        sendPasswordOtp.disabled = true;

        try {
            const response = await fetch('/profile/send-password-otp', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({}) // No current password needed
            });

            const data = await response.json();

            if (data.success) {
                showToast(data.message, 'success');
                document.getElementById('otpSection').style.display = 'block';
                // Scroll to OTP section
                document.getElementById('otpSection').scrollIntoView({ behavior: 'smooth' });
            } else {
                showToast(data.message || 'Failed to send OTP', 'error');
            }
        } catch (error) {
            console.error('OTP error:', error);
            showToast('Failed to send OTP', 'error');
        } finally {
            sendPasswordOtp.innerText = originalText;
            sendPasswordOtp.disabled = false;
        }
    });
}

// Change Password with OTP
const changePasswordBtn = document.getElementById('changePasswordBtn');
if (changePasswordBtn) {
    changePasswordBtn.addEventListener('click', async () => {
        const otp = document.getElementById('otpInput').value;
        const newPassword = document.getElementById('newPassword').value;

        if (!otp) {
            showToast('Please enter the OTP', 'error');
            return;
        }

        try {
            const response = await fetch('/profile/change-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ otp, newPassword })
            });

            const data = await response.json();

            if (data.success) {
                showToast(data.message, 'success');
                // Clear form
                document.getElementById('newPassword').value = '';
                document.getElementById('confirmPassword').value = '';
                document.getElementById('otpInput').value = '';
                document.getElementById('otpSection').style.display = 'none';
            } else {
                showToast(data.message || 'Failed to change password', 'error');
            }
        } catch (error) {
            console.error('Password change error:', error);
            showToast('Failed to change password', 'error');
        }
    });
}

// Edit Modal Logic
let currentEditField = null;

function openEditModal(field, currentValue) {
    currentEditField = field;
    const modal = document.getElementById('editModal');
    const title = document.getElementById('editModalTitle');
    const label = document.getElementById('editLabel');
    const input = document.getElementById('editInput');

    if (field === 'name') {
        title.innerText = 'Edit Full Name';
        label.innerText = 'Full Name';
        input.type = 'text';
    } else if (field === 'phone') {
        title.innerText = 'Edit Phone Number';
        label.innerText = 'Phone Number';
        input.type = 'tel';
    }

    input.value = currentValue;
    modal.style.display = 'flex';
}

function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
    currentEditField = null;
}

const saveEditBtn = document.getElementById('saveEditBtn');
if (saveEditBtn) {
    saveEditBtn.addEventListener('click', async () => {
        const input = document.getElementById('editInput');
        const newValue = input.value.trim();

        if (!newValue) {
            showToast('Please enter a value', 'error');
            return;
        }

        const payload = {};
        payload[currentEditField] = newValue;

        // Show loading
        saveEditBtn.innerText = 'Saving...';
        saveEditBtn.disabled = true;

        try {
            const response = await fetch('/profile/update', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await response.json();

            if (data.success) {
                showToast(data.message, 'success');

                // Update UI
                if (currentEditField === 'name') {
                    document.getElementById('displayName').innerText = newValue;
                    // Also update header name if possible, or reload
                    setTimeout(() => location.reload(), 1000);
                } else if (currentEditField === 'phone') {
                    document.getElementById('displayPhone').innerText = newValue;
                    closeEditModal();
                }
            } else {
                showToast(data.message || 'Update failed', 'error');
            }
        } catch (error) {
            console.error('Update error:', error);
            showToast('Update failed', 'error');
        } finally {
            saveEditBtn.innerText = 'Save Changes';
            saveEditBtn.disabled = false;
        }
    });
}

// Toast Notification
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast toast-${type} show`;

    // Add icon based on type
    let icon = '';
    if (type === 'success') icon = '✓ ';
    if (type === 'error') icon = '✕ ';
    toast.textContent = icon + message;

    setTimeout(() => {
        toast.className = 'toast';
    }, 3000);
}

// Close modal if clicking outside
window.onclick = function (event) {
    const editModal = document.getElementById('editModal');
    if (event.target == editModal) {
        closeEditModal();
    }
}
