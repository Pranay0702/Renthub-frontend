import React from 'react';
import { m as motion } from 'framer-motion';

const animations = {
    initial: { opacity: 0, y: 15 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -15 },
};

export default function AnimatedPage({ children }) {
    return (
        <motion.div
            variants={animations}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{
                duration: 0.4,
                ease: [0.22, 1, 0.36, 1] // Premium 'Apple-like' easing curve
            }}
            style={{ width: '100%', height: '100%' }}
        >
            {children}
        </motion.div>
    );
}