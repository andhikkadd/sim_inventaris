<?php

namespace App\Exceptions;

use Exception;

class InsufficientStockException extends Exception
{
    public function __construct(string $message, public array $errors = [])
    {
        parent::__construct($message);
    }
}

