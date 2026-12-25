// ============================================
// ETHEREAL BALANCE - COMMUNITY SIGNUP
// ============================================
import { db, collection, addDoc, getDocs, query, where, serverTimestamp } from './firebase-config.js';

const form = document.getElementById('communitySignupForm');
const msgEl = document.getElementById('communitySignupMsg');

if (form) {
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('communityEmail').value.trim().toLowerCase();
        const btn = form.querySelector('button[type="submit"]');

        btn.disabled = true;
        btn.textContent = 'Joining...';
        if (msgEl) { msgEl.textContent = ''; msgEl.className = 'community-signup-msg'; }

        try {
            // Check for duplicate
            const existing = await getDocs(query(collection(db, 'subscribers'), where('email', '==', email)));
            if (!existing.empty) {
                if (msgEl) { msgEl.textContent = "You're already on the list! 🎉"; msgEl.className = 'community-signup-msg success'; }
                btn.disabled = false;
                btn.textContent = 'Join Now';
                return;
            }

            await addDoc(collection(db, 'subscribers'), {
                email,
                subscribedAt: serverTimestamp(),
                source: 'website-signup',
                active: true
            });

            form.reset();
            if (msgEl) { msgEl.textContent = "You're in! Welcome to the community 🌿"; msgEl.className = 'community-signup-msg success'; }
            btn.textContent = 'Joined!';
        } catch (err) {
            console.error('Signup error:', err);
            if (msgEl) { msgEl.textContent = 'Something went wrong. Please try again.'; msgEl.className = 'community-signup-msg error'; }
            btn.disabled = false;
            btn.textContent = 'Join Now';
        }
    });
}
