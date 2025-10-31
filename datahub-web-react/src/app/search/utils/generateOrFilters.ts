import { FILTER_DELIMITER, UnionType } from '@app/search/utils/constants';

import { AndFilterInput, FacetFilterInput } from '@types';

// Browse page enhancement - Optum specific code
function constructAnd(filters: FacetFilterInput[], nestedFilterMap: Map<string, AndFilterInput[]>, nestedMapIndex): AndFilterInput[] {
    const finalFilters: AndFilterInput[] = [];
    if (nestedMapIndex < Array.from(nestedFilterMap.keys()).length) {
        const nestedKey = Array.from(nestedFilterMap.keys())[nestedMapIndex];
        const nestedValues = nestedFilterMap.get(nestedKey);
        for (const nestedValue of (nestedValues || [])) {
            const newFilters = [...filters , ...(nestedValue?.and || [])];
            finalFilters.push(...constructAnd(newFilters, nestedFilterMap, nestedMapIndex+1));
        }
    }
    if (finalFilters.length === 0) {
        finalFilters.push({
            and: filters,
        });
    }
    return finalFilters;
}
// Generates a list of AND filter inputs to be combined in orFilters. This is used when unionType is OR or AND.
// When unionType = OR, pass in empty `filters` so the nested filters live alone in their AND statement.
// When unionType = AND, pass in all filters to combine with each nested filter to get AND between filter types,
// but OR within a nested filter.
function generateInputWithNestedFilters(
    filters: FacetFilterInput[],
    nestedFilters: FacetFilterInput[],
    unionType: UnionType
) {

    const nestedFilterMap = new Map<string, AndFilterInput[]>();
    nestedFilters.forEach((nestedFilter) => {
        const filtersWithNestedFilters: AndFilterInput[] = nestedFilterMap.get(nestedFilter.field) || [];
        const [entity, subType] = nestedFilter.field.split(FILTER_DELIMITER);
        nestedFilter.values?.forEach((value) => {
            const [entityValue, subTypeValue] = value.split(FILTER_DELIMITER);
            const andFilters = [{ field: entity, values: [entityValue] }];
            if (subTypeValue) {
                andFilters.push({ field: subType, values: [subTypeValue] });
            }
            filtersWithNestedFilters.push({ and: andFilters });
        });
        nestedFilterMap.set(nestedFilter.field, filtersWithNestedFilters);
    });

    const finalFilters: AndFilterInput[] = [];

    if (unionType === UnionType.OR) {
        for (const nestedKey of Array.from(nestedFilterMap.keys())) {
            const nestedValues = nestedFilterMap.get(nestedKey);
            for (const nestedValue of (nestedValues || [])) {
                finalFilters.push(nestedValue);
            }
        }
    } else if (nestedFilterMap.size > 0) {
            const nestedKey = Array.from(nestedFilterMap.keys())[0];
            const nestedValues = nestedFilterMap.get(nestedKey);
            for (const nestedValue of (nestedValues || [])) {
                const newFilters = [...filters , ...(nestedValue?.and || [])];
                finalFilters.push(...constructAnd(newFilters, nestedFilterMap, 1));
            }
        }

    return finalFilters;
}

export function generateOrFilters(
    unionType: UnionType,
    filters: FacetFilterInput[],
    excludedFilterFields: string[] = [],
): AndFilterInput[] {
    if ((filters?.length || 0) === 0) {
        return [];
    }
    const nonNestedFilters = filters.filter(
        (f) => !f.field.includes(FILTER_DELIMITER) && !excludedFilterFields?.includes(f.field),
    );
    const nestedFilters = filters.filter(
        (f) => f.field.includes(FILTER_DELIMITER) && !excludedFilterFields?.includes(f.field),
    );

    if (unionType === UnionType.OR) {
        const orFiltersWithNestedFilters = generateInputWithNestedFilters([], nestedFilters, unionType);
        const orFilters = nonNestedFilters.map((filter) => ({
            and: [filter],
        }));
        return [...orFilters, ...orFiltersWithNestedFilters];
    }
    const andFiltersWithNestedFilters = generateInputWithNestedFilters(nonNestedFilters, nestedFilters, unionType);

    if (andFiltersWithNestedFilters.length) {
        return andFiltersWithNestedFilters;
    }

    return [
        {
            and: nonNestedFilters,
        },
    ];
}