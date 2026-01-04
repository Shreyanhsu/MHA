/**
 * Utility to conditionally join classNames
 * Useful for building dynamic Tailwind classes
 * 
 * Usage: classNames('px-4', isActive && 'bg-teal-500', 'text-white')
 * Output: 'px-4 bg-teal-500 text-white'
 */
export function classNames(...classes: (string | undefined | false)[]) {
  return classes.filter(Boolean).join(" ");
}

