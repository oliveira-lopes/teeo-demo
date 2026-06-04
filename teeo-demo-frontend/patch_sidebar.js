const fs = require('fs');
const file = 'src/components/Sidebar.tsx';
let content = fs.readFileSync(file, 'utf8');

// Substitui as linhas antigas de importação de ícones por uma linha limpa unificada
content = content.replace(/import { MeusParquesIcon, UsersThreeIcon } from ".\/icons";\s*import MinhasTurbinasIcon from ".\/icons\/MinhasTurbinas";/g, 'import { MeusParquesIcon, UsersThreeIcon, MinhasTurbinasIcon } from "./icons.tsx";');
content = content.replace(/import { MeusParquesIcon, UsersThreeIcon } from '.\/icons';\s*import MinhasTurbinasIcon from '.\/icons\/MinhasTurbinas';/g, 'import { MeusParquesIcon, UsersThreeIcon, MinhasTurbinasIcon } from "./icons.tsx";');

fs.writeFileSync(file, content, 'utf8');
