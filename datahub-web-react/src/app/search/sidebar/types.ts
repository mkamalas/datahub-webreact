import useGetSearchQueryInputs from '@app/search/useGetSearchQueryInputs';

export type SidebarFilters = Pick<
    ReturnType<typeof useGetSearchQueryInputs>,
    // Optum Search Extension - to handle exact match search
    'entityFilters' | 'query' | 'orFilters' | 'viewUrn' | 'isExactMatchSearch'
>;
