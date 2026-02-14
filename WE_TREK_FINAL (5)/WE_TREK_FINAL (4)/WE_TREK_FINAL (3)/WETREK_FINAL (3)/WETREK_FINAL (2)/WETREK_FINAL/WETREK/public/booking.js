// booking.js - Handles booking flow modals, OTP, and payment confirmation

document.addEventListener('DOMContentLoaded', () => {
    const isLoggedIn = window.isLoggedIn; // set from server side in index.ejs

    // Attach listeners to all Book Now buttons
    document.querySelectorAll('form[action^="/book/"] button[type="submit"]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const form = btn.closest('form');
            const action = form.getAttribute('action');
            const packageId = action.split('/').pop();
            handleAction(packageId, 'book');
        });
    });

    // Handle Book Now button in Modal
    const modalBookBtn = document.getElementById('modal-book-btn');
    if (modalBookBtn) {
        modalBookBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const packageId = modalBookBtn.getAttribute('data-package-id');
            if (packageId) {
                handleAction(packageId, 'book');
            } else {
                console.error('No package ID found on modal button');
            }
        });
    }

    // Attach listeners to Subscribe buttons - REMOVED to avoid double modal with new membership logic
    // document.querySelectorAll('.subscribe-btn').forEach(btn => {
    //     btn.addEventListener('click', (e) => {
    //         e.preventDefault();
    //         const plan = btn.getAttribute('data-plan');
    //         handleAction(plan, 'subscribe');
    //     });
    // });

    function handleAction(id, type) {
        if (!isLoggedIn) {
            showModal('auth-modal');
            return;
        }

        // Show payment confirmation modal
        showModal('payment-modal');

        const confirmBtn = document.getElementById('confirm-payment');

        // Remove previous listeners to avoid multiple calls
        const newConfirmBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

        newConfirmBtn.addEventListener('click', async () => {
            try {
                window.location.href = "/payment/dummy-razorpay.html";

                let url = type === 'book' ? `/book/${id}` : `/subscribe/${id}`;
                const res = await fetch(url, { method: 'POST' });

                if (res.status === 400) {
                    // Phone missing
                    hideModal('payment-modal');
                    showModal('phone-modal');
                } else if (res.ok) {
                    const data = await res.json();
                    hideModal('payment-modal');

                    // Show notification modal with email
                    const notificationEmail = document.getElementById('notification-email');
                    notificationEmail.textContent = data.userEmail || 'your email';
                    showModal('notification-modal');
                } else {
                    const errorData = await res.json();
                    alert('Failed: ' + (errorData.message || 'Unknown error'));
                }
            } catch (err) {
                console.error('Error', err);
                alert('An error occurred');
            }
        });
    }

    // Phone modal send OTP handler
    const sendOtpBtn = document.getElementById('send-otp');
    if (sendOtpBtn) {
        sendOtpBtn.addEventListener('click', async () => {
            const phone = document.getElementById('phone-input').value.trim();
            if (!phone) {
                alert('Please enter a phone number');
                return;
            }
            try {
                const res = await fetch('/profile/update-phone', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ phone })
                });
                const data = await res.json();
                if (data.success) {
                    alert('OTP sent to your email. Please verify.');
                    hideModal('phone-modal');
                    // TODO: Show OTP verification modal (not implemented yet)
                } else {
                    alert('Error: ' + data.message);
                }
            } catch (e) {
                console.error(e);
                alert('Failed to send OTP');
            }
        });
    }

    // Close notification modal
    document.querySelectorAll('.close-notification-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            hideModal('notification-modal');
            window.location.reload(); // Reload to refresh the page
        });
    });

    // Modal close handlers
    document.querySelectorAll('.close-modal').forEach(el => {
        el.addEventListener('click', () => {
            const modal = el.closest('.modal');
            hideModal(modal.id);
            if (modal.id === 'notification-modal') {
                window.location.reload();
            }
        });
    });

    // Helper functions
    function showModal(id) {
        const modal = document.getElementById(id);
        if (modal) modal.style.display = 'block';
    }
    function hideModal(id) {
        const modal = document.getElementById(id);
        if (modal) modal.style.display = 'none';
    }
});
