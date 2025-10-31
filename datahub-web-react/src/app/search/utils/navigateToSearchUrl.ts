import * as QueryString from 'query-string';
import { RouteComponentProps } from 'react-router-dom';

import { UnionType, ORIGIN_FILTER_NAME, TYPE_NAMES_FILTER_NAME, PACKAGE_FILTER_NAME, GLOSSARY_TERMS_FILTER_NAME } from '@app/search/utils/constants';
import { matchesOrigin } from '../filters/utils';

import filtersToQueryStringParams from '@app/search/utils/filtersToQueryStringParams';
import { PageRoutes } from '@conf/Global';

import { EntityType, FacetFilterInput } from '@types';

export const navigateToSearchUrl = ({
    type: newType,
    query: newQuery,
    page: newPage = 1,
    filters: newFilters,
    unionType = UnionType.AND,
    selectedSortOption,
    history,
    data,
    isExactMatchSearch,
}: {
    type?: EntityType;
    query?: string;
    page?: number;
    filters?: Array<FacetFilterInput>;
    history?: RouteComponentProps['history'];
    selectedSortOption?: string;
    unionType?: UnionType;
    data?: any;
    isExactMatchSearch?: boolean; // Optum Search Extension - to handle exact match search
}) => {

    // Browse page enhancement - Optum specific code
    const originFilter = data?.aggregateAcrossEntities?.facets?.find((f) => f.field === ORIGIN_FILTER_NAME);
    const subTypeFilter = data?.aggregateAcrossEntities?.facets?.find((f) => f.field === TYPE_NAMES_FILTER_NAME);

    const constructedFilters = newFilters
        ?.map((filter) => {
            if (filter.field === PACKAGE_FILTER_NAME) {
                filter.field = GLOSSARY_TERMS_FILTER_NAME;
            }
            if (filter.field === ORIGIN_FILTER_NAME) {
                const modifiedValues = originFilter?.aggregations
                                        ?.filter((agg) => matchesOrigin(agg.value, filter.values))
                                        ?.map((agg) => agg.value);
                return {
                    ...filter,
                    values: (modifiedValues && modifiedValues.length > 0) ? modifiedValues : filter.values,
                };
            } if (filter.field === TYPE_NAMES_FILTER_NAME) {
                return {
                    ...filter,
                    values:
                        filter.values?.map((filterValue) =>
                                subTypeFilter?.aggregations
                                    ?.filter((agg) => agg.value.toLowerCase() === filterValue.toLowerCase())
                                    ?.map((agg) => agg.value)
                                    ?.at(0)
                                || filterValue
                        ),
                };
            }
            return filter;
        }) || [];
    if (newType) {
        constructedFilters.push({ field: 'entity', values: [newType] });
    }

    const search = QueryString.stringify(
        {
            ...filtersToQueryStringParams(constructedFilters),
            query: encodeURIComponent(newQuery || ''),
            page: newPage,
            unionType,
            sortOption: selectedSortOption,
            isExactMatchSearch, // Optum Search Extension - to handle exact match search
        },
        { arrayFormat: 'comma' },
    );

    if (history) {
        history.push({
            pathname: `${PageRoutes.SEARCH}`,
            search,
        });
    }

    return search;
};
