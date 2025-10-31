import React from 'react';
import { Button, Row, Select } from 'antd';
import './PaginationButtons.less';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';

interface PaginationProps {
    onPageChange: (page: number) => void;
    totalCount: number;
    currentPage: number;
    pageSize: number;
    showSizeChanger?: boolean;
    onShowSizeChange?: (_currNum: number, newNum: number) => void;
    pageSizeOptions?: string[];
}
const Pagination = (props: PaginationProps) => {
    const { onPageChange, totalCount, currentPage, pageSize } = props;

    const totalPageCount = [Math.ceil(totalCount / pageSize)];

    const onNext = () => {
        onPageChange(currentPage + 1);
    };

    const onPrevious = () => {
        onPageChange(currentPage - 1);
    };

    return (
        <>
            <Row style={{ justifyContent: 'right', paddingTop: '25px' }}>
                <h5 className="button-text" style={{ fontWeight: 'bold' }}>
                    PAGE
                </h5>
                <Button className="button-boxes" style={{ width: '56px', height: '48px', background: 'white' }}>
                    {currentPage}
                </Button>
                <h6 className="button-text" style={{ fontSize: '16px' }}>
                    of {totalPageCount}
                </h6>
                <Button className="button-boxes" onClick={onPrevious} disabled={currentPage === 1}>
                    <LeftOutlined style={{ color: '#31629B' }} />
                </Button>
                <Row style={{ width: '5px' }} />
                <Button
                    className="button-boxes"
                    onClick={onNext}
                    disabled={currentPage === Math.ceil(totalCount / pageSize)}
                >
                    <RightOutlined style={{ color: '#31629B' }} />
                </Button>
                {props?.showSizeChanger && (
                    <Select 
                        style= {{ margin: '10px' }}
                        value={props.pageSize}
                        onChange={(value) => props?.onShowSizeChange?.(pageSize, value)}>
                        {props?.pageSizeOptions?.map((pageSizeOption) => 
                            <Select.Option value={isNaN(Number(pageSizeOption)) ? 0 : Number(pageSizeOption)}>
                                {pageSizeOption} / page
                            </Select.Option>
                        ) || <></>}    
                    </Select>
                )}
            </Row>
        </>
    );
};

export default Pagination;
