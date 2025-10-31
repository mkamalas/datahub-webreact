export const DATA_PROTECTION_PREFIX = 'data_protection_';
export const GLOSSARY_URN_PREFIX = 'urn:li:glossaryTerm:';
export const DATA_PROTECTION_GLOSSARY_NAME = 'Data Protection Glossary';
export const DATA_PROTECTION_GLOSSARY_TERM_URN_PREFIX = GLOSSARY_URN_PREFIX + DATA_PROTECTION_PREFIX;

export function capitalizeFirstLetter(str?: string | null) {
    if (!str) {
        return undefined;
    }
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export function lowerFirstLetter(str?: string | null) {
    if (!str) {
        return undefined;
    }
    return str.charAt(0).toLowerCase() + str.slice(1);
}

export function capitalizeFirstLetterOnly(str?: string | null) {
    if (!str) {
        return undefined;
    }
    return str.charAt(0).toUpperCase() + str.slice(1);
}

export function validateCustomUrnId(str: string) {
    if (str.indexOf(' ') > 0) return false;
    if (str.indexOf(',') > 0) return false;
    if (str.indexOf('(') > 0) return false;
    if (str.indexOf(')') > 0) return false;
    if (str.indexOf(':') > 0) return false;
    return true;
}

export function validateDataProtectionGlossaryTermId(str: string): true | string {
    if (!str.startsWith(DATA_PROTECTION_PREFIX)) {
        return `ID must start with "${DATA_PROTECTION_PREFIX}"`;
    }
    if (str.length < 17 || str.length > 256) {
        return `ID must be between 17 and 256 characters.`;
    }
    // Only lowercase letters, numbers, "." and "_" allowed
    const validPattern = /^[a-z0-9_]+$/;
    if (!validPattern.test(str)) {
        return 'ID can only contain lowercase letters, numbers, and "_"';
    }
    return true;
}

export function isDataProtectionGlossaryParent(
    data: any, 
    entityType: 'glossaryNode' | 'glossaryTerm', 
): boolean {
    const parentNodes = entityType === 'glossaryNode' 
        ? data?.[entityType]?.parentNodes?.nodes || []
        : data?.parentNodes?.nodes || [];
    const nodeList: any[] = [];
    parentNodes.forEach((node: any) => {
        nodeList.push(node?.properties?.name);
    });

    const isParent = nodeList.some((name) => name === DATA_PROTECTION_GLOSSARY_NAME);
    const isSelf = data?.[entityType]?.properties?.name === DATA_PROTECTION_GLOSSARY_NAME;

    return isParent || isSelf;
}


export function pluralize(count: number, noun: string, suffix = 's') {
    return count !== 1 ? pluralizeIfIrregular(noun, suffix) : noun;
}

export function forcePluralize(noun: string, suffix = 's') {
    return `${noun}${suffix}`;
}

export function pluralizeIfIrregular(noun: string, suffix = 's'): string {
    const irregularPlurals: Record<string, string> = {
        query: 'queries',
        match: 'matches',
    };

    if (irregularPlurals.hasOwnProperty(noun?.toLowerCase())) {
        return irregularPlurals[noun?.toLowerCase()];
    }
    return `${noun}${suffix}`;
}