import React from 'react';

interface TacticalButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'danger' | 'neutral';
}

export const TacticalButton: React.FC<TacticalButtonProps> = ({ 
  children, 
  variant = 'primary', 
  className = '', 
  ...props 
}) => {
  const baseStyle = "relative font-military uppercase tracking-widest py-4 px-8 border-2 transition-all duration-200 clip-path-polygon group active:scale-95";
  
  const variants = {
    primary: "border-[#00ff41] text-[#00ff41] hover:bg-[#00ff41] hover:text-black shadow-[0_0_10px_rgba(0,255,65,0.3)]",
    danger: "border-red-500 text-red-500 hover:bg-red-500 hover:text-black shadow-[0_0_10px_rgba(255,0,0,0.3)]",
    neutral: "border-gray-500 text-gray-400 hover:border-gray-300 hover:text-gray-200"
  };

  return (
    <button 
      className={`${baseStyle} ${variants[variant]} ${className} disabled:opacity-50 disabled:cursor-not-allowed`}
      {...props}
    >
      <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-current"></span>
      <span className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-current"></span>
      <span className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-current"></span>
      <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-current"></span>
      {children}
    </button>
  );
};
