// What is new in the menu. Take a line out when it is not news anymore.
const TAGS = { '/pages/seat-finder': 'Updated', '/pages/degree-tracker': 'New' };

/** A small tag next to, or above, the name of a tool. */
export default function NavTag({ href, className = '' }) {
    const tag = TAGS[href];
    return tag ? <span className={`whitespace-nowrap rounded-full px-1.5 text-[0.6875rem] font-bold leading-[1.0625rem] tracking-normal ${tag === 'New' ? 'bg-burgundy text-white' : 'bg-[#f3c14b] text-[#3b2702]'} ${className}`}>{tag}</span> : null;
}
