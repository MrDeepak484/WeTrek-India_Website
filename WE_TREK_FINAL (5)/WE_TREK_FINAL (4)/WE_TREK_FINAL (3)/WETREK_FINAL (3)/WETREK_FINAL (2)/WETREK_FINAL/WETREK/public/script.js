/*
   We Trek India - Main Script
   Handles: Navbar Scroll Effect, Mobile Menu Toggle
*/

document.addEventListener('DOMContentLoaded', () => {

    // --- Navbar Scroll Effect ---
    const navbar = document.getElementById('navbar');

    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // --- Mobile Menu Toggle ---
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const navLinks = document.getElementById('nav-links');
    const navLinksItems = document.querySelectorAll('.nav-link');

    mobileMenuBtn.addEventListener('click', () => {
        navLinks.classList.toggle('active');

        // Animate hamburger to X (optional simple toggle)
        mobileMenuBtn.classList.toggle('active');
    });

    // Close mobile menu when a link is clicked
    navLinksItems.forEach(link => {
        link.addEventListener('click', () => {
            if (navLinks.classList.contains('active')) {
                navLinks.classList.remove('active');
                mobileMenuBtn.classList.remove('active');
            }
        });
    });

    // --- Smooth Scrolling for Anchor Links (Optional, CSS does this but JS is safer for older browsers) ---
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            if (targetId === '#') return;

            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                // Offset for fixed navbar
                const headerOffset = 70;
                const elementPosition = targetElement.getBoundingClientRect().top;
                const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: "smooth"
                });
            }
        });
    });
    // --- Modal Logic ---
    const packageModal = document.getElementById('package-modal');
    const authModal = document.getElementById('auth-modal');
    const closeBtns = document.querySelectorAll('.close-modal, .close-auth-modal');

    // View Details Buttons
    document.querySelectorAll('.view-details-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const title = btn.dataset.title;
            const description = btn.dataset.description;
            const image = btn.dataset.image;
            const price = btn.dataset.price;
            const duration = btn.dataset.duration;
            const location = btn.dataset.location;

            document.getElementById('modal-title').textContent = title;
            document.getElementById('modal-description').textContent = description;
            document.getElementById('modal-image').src = image;
            document.getElementById('modal-meta').textContent = `${location} | ${duration}`;
            document.getElementById('modal-price').textContent = `₹${price}`;

            // Update Book Button in Modal
            const bookBtn = document.getElementById('modal-book-btn');
            if (bookBtn) {
                bookBtn.setAttribute('data-package-id', btn.dataset.packageId);
            }
        });
    });

    // Close Modals
    closeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            packageModal.style.display = 'none';
            authModal.style.display = 'none';
        });
    });

    window.addEventListener('click', (e) => {
        if (e.target === packageModal) packageModal.style.display = 'none';
        if (e.target === authModal) authModal.style.display = 'none';
    });

    // View Details Click (Updated to include opening modal) - REMOVED as we use direct links now
    // document.querySelectorAll('.view-details-btn').forEach(btn => {
    //     btn.addEventListener('click', () => {
    //         const title = btn.dataset.title;
    //         const description = btn.dataset.description;
    //         const image = btn.dataset.image;
    //         const price = btn.dataset.price;
    //         const duration = btn.dataset.duration;
    //         const location = btn.dataset.location;

    //         document.getElementById('modal-title').textContent = title;
    //         document.getElementById('modal-description').textContent = description;
    //         document.getElementById('modal-image').src = image || 'https://via.placeholder.com/800x600';
    //         document.getElementById('modal-meta').textContent = `${location} | ${duration}`;
    //         document.getElementById('modal-price').textContent = `₹${price}`;

    //         packageModal.style.display = 'block';
    //     });
    // });

    // Auth Protection for Booking & Membership
    document.querySelectorAll('.auth-required, .pricing-card button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (typeof isLoggedIn !== 'undefined' && !isLoggedIn) {
                e.preventDefault();
                authModal.style.display = 'block';
            }
        });
    });

    // Handle Form Submissions for Booking (when not logged in)
    document.querySelectorAll('.auth-required-form').forEach(form => {
        form.addEventListener('submit', (e) => {
            if (typeof isLoggedIn !== 'undefined' && !isLoggedIn) {
                e.preventDefault();
                authModal.style.display = 'block';
            }
        });
    });

    // --- Membership Modal Logic ---
    let currentPlan = null;
    let currentPlanPrice = null;

    window.openMembershipModal = function(plan, price) {
        console.log('Opening membership modal for:', plan);
        if (typeof isLoggedIn !== 'undefined' && !isLoggedIn) {
            window.location.href = '/login/user';
            return;
        }
        currentPlan = plan;
        currentPlanPrice = price;
        document.getElementById('membershipModalText').innerText = `You are about to subscribe to the ${plan} Plan for ₹${price}.`;
        document.getElementById('membershipModal').style.display = 'flex';
    }

    window.closeMembershipModal = function() {
        document.getElementById('membershipModal').style.display = 'none';
        currentPlan = null;
        currentPlanPrice = null;
    }

    window.submitMembership = function() {
        if (!currentPlan) return;

        const proceedBtn = document.querySelector('#membershipModal .btn-proceed');
        const originalText = proceedBtn.innerText;
        proceedBtn.innerText = 'Processing...';
        proceedBtn.disabled = true;

        fetch(`/subscribe/${currentPlan}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                closeMembershipModal();
                document.getElementById('successMessage').innerText = data.message;
                // document.getElementById('successQrCode').src = data.qrCodeUrl; // If backend returns QR code for membership
                document.getElementById('successModal').style.display = 'flex';
            } else {
                alert('Subscription Failed: ' + data.message);
                closeMembershipModal();
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('An error occurred.');
            closeMembershipModal();
        })
        .finally(() => {
            proceedBtn.innerText = originalText;
            proceedBtn.disabled = false;
        });
    }

    // Update window click to close membership modal too
    window.addEventListener('click', (e) => {
        const membershipModal = document.getElementById('membershipModal');
        if (e.target === membershipModal) {
            closeMembershipModal();
        }
    });

    // --- Chatbot Functionality ---
    const chatbotInput = document.getElementById('chatbot-input');
    const chatbotSend = document.getElementById('chatbot-send');
    const chatbotMessages = document.getElementById('chatbot-messages');
    const clearChatBtn = document.getElementById('clear-chat-btn');

    // Send message function
    function sendMessage() {
        const message = chatbotInput.value.trim();
        if (message === '') return;

        // Add user message
        addMessage(message, 'user');
        chatbotInput.value = '';

        // Simulate bot response (you can replace this with actual chatbot logic)
        setTimeout(() => {
            const responses = [
                "Hello! How can I help you with your trekking adventure today?",
                "I'd be happy to assist you with information about our packages!",
                "Feel free to ask me about destinations, pricing, or booking details.",
                "What type of adventure are you interested in - trekking, biking, or tourism?",
                "Let me know if you need help with membership plans or booking!"
            ];
            const randomResponse = responses[Math.floor(Math.random() * responses.length)];
            addMessage(randomResponse, 'bot');
        }, 1000);
    }

    // Add message to chat
    function addMessage(text, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;
        messageDiv.textContent = text;
        chatbotMessages.appendChild(messageDiv);
        chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
    }

    // Send message on button click
    chatbotSend.addEventListener('click', sendMessage);

    // Send message on Enter key
    chatbotInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });

    // Clear chat
    clearChatBtn.addEventListener('click', () => {
        chatbotMessages.innerHTML = '<div class="message bot">Hello! How can I help you with your trekking adventure today?</div>';
    });

});
