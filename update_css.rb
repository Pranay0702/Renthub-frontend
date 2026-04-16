require 'fileutils'

css_file = '/Users/pranay/Documents/Year3/sem2/RentHub/Renthub-frontend/src/index.css'
content = File.read(css_file)

content.gsub!(/var\(--radius-lg\);(\s+border:\s*1px\s*solid.*)/, 'var(--radius-xl);\1')
content.gsub!(/\.property-card\s*\{[^\}]*\}/) do |match|
  match.sub('border-radius: var(--radius-lg)', 'border-radius: var(--radius-xl)')
       .sub('box-shadow: var(--shadow-md)', 'box-shadow: none')
end
content.gsub!(/\.property-card:hover\s*\{[^\}]*\}/) do |match|
  match.sub('}', "  border-color: var(--primary-light);\n}")
end

content += <<~CSS

@keyframes ping {
  75%, 100% {
    transform: scale(2);
    opacity: 0;
  }
}
.animate-ping {
  animation: ping 1s cubic-bezier(0, 0, 0.2, 1) infinite;
}

.hover-bg-light:hover {
  background-color: var(--primary-light) !important;
  color: var(--primary) !important;
  border-color: var(--primary-light) !important;
}

.btn-ghost-danger {
  color: var(--text-muted);
  background: transparent;
  border: none;
  transition: all 0.2s ease;
}
.btn-ghost-danger:hover {
  color: var(--danger);
  background: #fef2f2;
}

CSS

File.write(css_file, content)
