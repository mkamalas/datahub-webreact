export interface DFDatasetAttribute {
    name: string;
}

export const useAttributes = (): DFDatasetAttribute[] => {
    return [
        { name: 'Certified' }, //
        { name: 'Published' },
    ];
};
