import React, { ReactNode, createContext, useContext } from 'react';

import { FacetFilterInput, FilterOperator } from '@types';
import { FILTER_DELIMITER } from '../utils/constants';

type SidebarContextValue = {
    selectedFilters: Array<FacetFilterInput>;
    onChangeFilters: (filters: Array<FacetFilterInput>) => void;
    searchParam?:string | undefined;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

type Props = {
    children: ReactNode;
    selectedFilters: Array<FacetFilterInput>;
    onChangeFilters: (filters: Array<FacetFilterInput>) => void;
    searchParam?:string;
};

export const SidebarProvider = ({ children, selectedFilters, onChangeFilters, searchParam }: Props) => {
    return (
        <SidebarContext.Provider
            value={{
                selectedFilters,
                onChangeFilters,
                searchParam,
            }}
        >
            {children}
        </SidebarContext.Provider>
    );
};

export const useSidebarContext = () => {
    const context = useContext(SidebarContext);
    if (context === null) throw new Error(`${useSidebarContext.name} must be used under a ${SidebarProvider.name}`);
    return context;
};

export const useSelectedFilters = () => {
    return useSidebarContext().selectedFilters;
};

export const useHasFilterField = (field: string) => {
    const selectedFilters = useSelectedFilters();
    return selectedFilters.some(
        (filter) => filter.field === field && filter.condition === FilterOperator.Equal && !filter.negated,
    );
};

export const useHasFilterFieldDelimiter = (field: string) => {
    const selectedFilters = useSelectedFilters();
    return selectedFilters.some(
        (filter) =>
            filter.field === field && filter.condition === FilterOperator.Equal &&
            !filter.negated && filter?.values?.some((value) => value.includes(FILTER_DELIMITER)),
    );
};

export const useHasFilterValue = (field: string, value: string | undefined, { prefix = false, suffix = false } = {}) => {
    const selectedFilters = useSelectedFilters();
    const matchFilter = (filter) => {
        if (prefix) {
            return filter.values?.some((f) => f.startsWith(value));
        } if (suffix) {
            return filter.values?.some((f) => f.endsWith(value));
        }
            return filter.values?.includes(value);

    }
    return (
        !!value &&
        selectedFilters.some(
            (filter) =>
                filter.field === field &&
                filter.condition === FilterOperator.Equal &&
                !filter.negated &&
                (matchFilter(filter)),
        )
    );
};

export const useOnChangeFilters = () => {
    return useSidebarContext().onChangeFilters;
};
