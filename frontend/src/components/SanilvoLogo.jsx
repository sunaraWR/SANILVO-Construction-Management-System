/** light = white wordmark for dark UIs; dark = original black wordmark */
const LOGO_SRC = {
  light: '/sanilvo-logo-light.png',
  dark: '/sanilvo-logo.png',
};

const sizes = {
  sm: 'h-10',
  md: 'h-14',
  lg: 'h-20',
  xl: 'h-28',
};

export default function SanilvoLogo({
  size = 'md',
  className = '',
  blend = false,
  variant = 'light',
}) {
  return (
    <img
      src={LOGO_SRC[variant] || LOGO_SRC.light}
      alt="Sanilvo Construction (Pvt) Ltd"
      className={`w-auto object-contain ${sizes[size] || sizes.md} ${
        blend ? 'mix-blend-multiply' : ''
      } ${className}`}
    />
  );
}
