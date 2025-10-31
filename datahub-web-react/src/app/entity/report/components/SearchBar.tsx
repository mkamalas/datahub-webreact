import React from 'react';
import { ClearIcon, SearchIcon, StyledSearchBar } from '../../../shared/styleUtils';

const SearchBar = ({ placeholderText, originalTableData, setUpdatedData, setUpdatedExcel }) => {
    const handleSearch = (value) => {
        if (value === '') {
            setUpdatedData(originalTableData);
            setUpdatedExcel(originalTableData);
        } else {
            const filterTable = originalTableData.filter((o) =>
                Object.keys(o).some((k) => String(o[k]).toLowerCase().includes(value.toLowerCase())),
            );
            setUpdatedData(filterTable);
            setUpdatedExcel(filterTable);
        }
    };

    return (
        <StyledSearchBar
            placeholder={placeholderText}
            onChange={(e) => handleSearch(e.target.value)}
            allowClear={{ clearIcon: <ClearIcon /> }}
            onFocus={(e) => handleSearch(e.target.value)}
            onBlur={(e) => handleSearch(e.target.value)}
            prefix={<SearchIcon style={{ color: '#8C8C8C' }} />}
        />
    );
};

export default SearchBar;
